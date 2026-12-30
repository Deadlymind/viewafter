// Local metres east, north and up. Image coordinates in widths, from photo centre.
export function project([heading, pitch, roll, f], [e, n, h]) {
  const lateral = e * Math.cos(heading) - n * Math.sin(heading)
  const front = e * Math.sin(heading) + n * Math.cos(heading)
  const up = h * Math.cos(pitch) - front * Math.sin(pitch)
  const depth = h * Math.sin(pitch) + front * Math.cos(pitch)
  const u = lateral * Math.cos(roll) + up * Math.sin(roll)
  const v = lateral * Math.sin(roll) - up * Math.cos(roll)
  return [f * u / depth, f * v / depth, depth]
}

function solve(rows) {
  for (let i = 0; i < 4; i++) {
    const pivot = rows[i][i]
    for (let j = i; j <= 4; j++) rows[i][j] /= pivot
    for (let k = 0; k < 4; k++) {
      if (k === i) continue
      const factor = rows[k][i]
      for (let j = i; j <= 4; j++) rows[k][j] -= factor * rows[i][j]
    }
  }
  return rows.map(row => row[4])
}

// Whiten the residual for each match using tap error plus the *projected*
// uncertainty from a metre of height error. A nearby roof has much less say
// in pitch than a distant one, while still providing useful bearing data.
function residual(camera, matches) {
  const result = []
  for (const {point, tap} of matches) {
    const [e, n, z] = point
    const [x, y, depth] = project(camera, point)
    if (depth <= 0.1) return null
    const [bx, by] = project(camera, [e, n, z + 0.01])
    const dx = (bx - x) / 0.01, dy = (by - y) / 0.01
    const a = Math.hypot(0.005, dx)
    const b = dx * dy / a
    const c = Math.sqrt(0.005 ** 2 + dy * dy - b * b)
    const u = (x - tap[0]) / a
    result.push(u, (y - tap[1] - b * u) / c)
  }
  return result
}

function initial(matches) {
  const f = 0.8
  let sx = 0, sy = 0, pitch = 0
  for (const {point: [e, n, z], tap: [x, y]} of matches) {
    const theta = Math.atan2(e, n) - Math.atan2(x, f)
    sx += Math.sin(theta)
    sy += Math.cos(theta)
    pitch += Math.atan2(z, Math.hypot(e, n)) + Math.atan2(y, Math.hypot(x, f))
  }
  return [Math.atan2(sx, sy), pitch / matches.length, 0, f]
}

const norm = r => r ? r.reduce((s, x) => s + x * x, 0) : Infinity

export function calibrate(matches) {
  if (matches.length !== 4 && matches.length !== 3) return null
  let params = initial(matches)
  let error = residual(params, matches)
  if (!error) return null
  let damping = 0.1
  for (let round = 0; round < 30; round++) {
    const derivatives = params.map((_, i) => {
      const shifted = params.slice()
      shifted[i] += 1e-6
      const r = residual(shifted, matches)
      return r?.map((v, k) => (v - error[k]) * 1e6)
    })
    if (derivatives.some(d => !d)) return null
    const dot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0)
    const step = solve(derivatives.map((a, i) => [
      ...derivatives.map((b, j) => dot(a, b) * (i === j ? 1 + damping : 1)),
      -dot(a, error)
    ]))
    const next = params.map((v, i) => v + step[i])
    next[3] = Math.max(0.25, Math.min(next[3], 4))
    const candidate = residual(next, matches)
    if (norm(candidate) < norm(error)) {
      params = next
      error = candidate
      damping /= 3
    } else damping *= 10
    if (Math.hypot(...step) < 1e-8) break
  }
  if (!Number.isFinite(norm(error))) return null
  return {camera: params, rms: Math.sqrt(norm(error) / error.length)}
}
