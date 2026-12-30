import assert from 'node:assert/strict'
import {calibrate, project} from '../src/camera.mjs'

let seed = Number(process.argv[2] ?? 4408) >>> 0
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const range = (lo, hi) => lo + random() * (hi - lo)
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
const radians = Math.PI / 180
const {sin, cos, atan, hypot, abs} = Math

// Independent pinhole renderer. Rays in the world use azimuth measured
// clockwise from north. Neither these basis vectors nor lens metadata are
// provided to the calibration function.
function realCamera(yaw, tilt, bank, lens) {
  const horizontal = [cos(yaw), -sin(yaw), 0]
  const vertical = [-sin(tilt)*sin(yaw), -sin(tilt)*cos(yaw), cos(tilt)]
  const axis = [cos(tilt)*sin(yaw), cos(tilt)*cos(yaw), sin(tilt)]
  const right = horizontal.map((x, i) => cos(bank)*x + sin(bank)*vertical[i])
  const down = horizontal.map((x, i) => sin(bank)*x - cos(bank)*vertical[i])
  return p => {
    const dot = v => p.reduce((s, x, i) => s + x*v[i], 0)
    const width = 2 * dot(axis) * Math.tan(lens / 2)
    return [dot(right) / width, dot(down) / width]
  }
}

const taps = [], heights = [], distances = [], errors = []
let hidden = 0, clipped = 0, corners = 0, offCentre = 0
for (let i = 0; i < 100; i++) {
  const eye = (1 + i % 10) * 3 + 1.55
  const lens = (50 + i * 30 / 99) * radians
  const yaw = range(-Math.PI, Math.PI)
  const tilt = range(-10, 4) * radians
  const truth = realCamera(yaw, tilt, range(-5, 5) * radians, lens)
  const aspect = [4/3, 16/9, 3/2, 3/4][i%4]
  const inFrame = ([x,y]) => abs(x) <= 0.5 && abs(y) <= 0.5 / aspect
  const polar = (angle, radius, z) => [radius * sin(angle), radius * cos(angle), z]
  const bearing = x => yaw + atan(x * 2 * Math.tan(lens/2))
  const matches = [-0.4, -0.14, 0.14, 0.4].map((offset, k) => {
    // Spread the four reference points across the frame. Choose a visible
    // corner of a plausible existing roof at each distance.
    const band = (k + i) % 4
    const d = range(25 + band*37.5, 62.5 + band*37.5)
    distances.push(d)
    let p, pixel
    do {
      p = polar(bearing(offset + range(-0.085, 0.085)), d, range(3, 50) - eye)
      pixel = truth(p)
    } while (!inFrame(pixel))
    const dz = normal()
    heights.push(dz)
    p[2] += dz
    return {point: p, tap: pixel.map(value => {
      const delta = normal() * 0.005
      taps.push(delta)
      return value + delta
    })}
  })
  const fit = calibrate(matches)
  const d = 40 + (i * 37 % 100) * 100 / 99
  // Some scenes put every top and bottom corner outside the photograph.
  // Reposition only the target, using visibility in the independent camera.
  // Never discard a visible test point based on the fitted result.
  const errorsHere = []
  let horizontal
  for(let attempt=0;attempt<100 && !errorsHere.length;attempt++){
    horizontal = range(-0.43, 0.43)
    const [e, n] = polar(bearing(horizontal), d)
    const w = range(4, 18), l = range(4, 14), angle = range(0, Math.PI)
    const ground = range(-4, 4) - eye
    const roof = ground + range(10, 55)
    for (const x of [-w, w]) for (const y of [-l, l]) for (const z of [ground, roof]) {
      const p = [e + x*cos(angle) + y*sin(angle), n + x*sin(angle) - y*cos(angle), z]
      const [u,v] = truth(p)
      if (!inFrame([u,v])) continue
      const [a,b] = fit ? project(fit.camera, p) : [Infinity, Infinity]
      errorsHere.push(hypot(u-a, v-b))
    }
    if(!errorsHere.length)hidden++
  }
  offCentre += abs(horizontal)>0.25
  assert(errorsHere.length, 'Every scene must contain visible test corners')
  corners += errorsHere.length
  clipped += errorsHere.length < 8
  errors.push(Math.max(...errorsHere))
}

function deviation(values) {
  const mean = values.reduce((s, x) => s + x, 0) / values.length
  return Math.sqrt(values.reduce((s, x) => s + (x-mean)**2, 0) / values.length)
}
const pass = errors.filter(v => v <= 0.02).length
errors.sort((a, b) => a - b)
console.log({pass, corners, clipped, offCentre, hidden, tapSD: deviation(taps), heightSD: deviation(heights),
  near: Math.min(...distances), far: Math.max(...distances),
  median: errors[49], p90: errors[89], worst: errors.at(-1)})
assert(abs(deviation(taps) - 0.005) < 0.0005)
assert(abs(deviation(heights) - 1) < 0.1)
assert(corners >= 450 && offCentre >= 25 && clipped >= 15)
assert(pass >= 90)
