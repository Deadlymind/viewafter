// Reads vector map tiles (Mapbox Vector Tile format) from OpenFreeMap.
// Runs in the page, in a worker and in Node.

export const SOURCE = "https://tiles.openfreemap.org/planet";
export const ZOOM = 14;
const EARTH = 40075016.686;

/** Walks through one protobuf message: [field, value, wire type]. */
function* fields(bytes) {
  let at = 0;
  const varint = () => {
    let result = 0;
    let scale = 1;
    let byte;
    do {
      if (at >= bytes.length) throw new RangeError();
      byte = bytes[at++];
      result += (byte & 127) * scale;
      scale *= 128;
    } while (byte & 128);
    return result;
  };
  while (at < bytes.length) {
    const tag = varint();
    const field = Math.floor(tag / 8);
    const wire = tag % 8;
    if (wire === 0) yield [field, varint(), 0];
    else if (wire === 2) {
      const length = varint();
      if (at + length > bytes.length) throw new RangeError();
      yield [field, bytes.subarray(at, at + length), 2];
      at += length;
    } else if (wire === 5) {
      yield [field, bytes.subarray(at, at + 4), 5];
      at += 4;
    } else if (wire === 1) {
      yield [field, bytes.subarray(at, at + 8), 1];
      at += 8;
    } else throw new RangeError();
  }
}

function packed(bytes) {
  const out = [];
  let at = 0;
  while (at < bytes.length) {
    let result = 0;
    let scale = 1;
    let byte;
    do {
      byte = bytes[at++];
      result += (byte & 127) * scale;
      scale *= 128;
    } while (byte & 128);
    out.push(result);
  }
  return out;
}

const decoder = new TextDecoder();

function readValue(bytes) {
  for (const [field, value] of fields(bytes)) {
    if (field === 1) return decoder.decode(value);
    if (field === 2) return new DataView(value.buffer, value.byteOffset, 4).getFloat32(0, true);
    if (field === 3) return new DataView(value.buffer, value.byteOffset, 8).getFloat64(0, true);
    if (field === 6) return value % 2 ? -(value + 1) / 2 : value / 2;
    if (field === 7) return value === 1;
    return value;
  }
  return null;
}

/** Turns the drawing commands of a feature into lists of points. */
function readParts(commands) {
  const parts = [];
  let x = 0;
  let y = 0;
  let part = null;
  let at = 0;
  while (at < commands.length) {
    const head = commands[at++];
    const what = head & 7;
    const times = head >> 3;
    if (what === 7) {
      if (part) part.closed = true;
      continue;
    }
    if (times < 0 || 2 * times > commands.length - at) throw new RangeError();
    for (let i = 0; i < times; i++) {
      const dx = commands[at++];
      const dy = commands[at++];
      x += (dx >>> 1) ^ -(dx & 1);
      y += (dy >>> 1) ^ -(dy & 1);
      if (what === 1) {
        part = [];
        parts.push(part);
      }
      part?.push(x, y);
    }
  }
  return parts;
}

/** Decodes a tile. Only the wanted layers are read. */
export function readTile(bytes, wanted) {
  const layers = {};
  for (const [field, body] of fields(bytes)) {
    if (field !== 3) continue;
    let name = "";
    let extent = 4096;
    const keys = [];
    const values = [];
    const raw = [];
    for (const [f, value] of fields(body)) {
      if (f === 1) name = decoder.decode(value);
      else if (f === 2) raw.push(value);
      else if (f === 3) keys.push(decoder.decode(value));
      else if (f === 4) values.push(readValue(value));
      else if (f === 5) extent = value;
    }
    if (wanted && !wanted.includes(name)) continue;
    layers[name] = {
      extent,
      features: raw.map((feature) => {
        const props = {};
        let type = 0;
        let parts = [];
        for (const [f, value] of fields(feature)) {
          if (f === 2) {
            const tags = packed(value);
            for (let i = 0; i + 1 < tags.length; i += 2) props[keys[tags[i]]] = values[tags[i + 1]];
          } else if (f === 3) type = value;
          else if (f === 4) parts = readParts(packed(value));
        }
        return { type, props, parts };
      }),
    };
  }
  return layers;
}

export const toWorld = (lat, lon) => {
  const r = (lat * Math.PI) / 180;
  return [(lon + 180) / 360, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2];
};

/** Metres per world unit at this latitude (the whole map is one unit wide). */
export const metresAt = (lat) => EARTH * Math.cos((lat * Math.PI) / 180);

/** Which tiles a circle around a place touches. */
export function tilesAround(lat, lon, radius) {
  const [wx, wy] = toWorld(lat, lon);
  const r = radius / metresAt(lat);
  const n = 2 ** ZOOM;
  const list = [];
  for (let y = Math.floor((wy - r) * n); y <= Math.floor((wy + r) * n); y++) {
    if (y < 0 || y >= n) continue;
    for (let x = Math.floor((wx - r) * n); x <= Math.floor((wx + r) * n); x++) list.push({ x: ((x % n) + n) % n, y, left: x, z: ZOOM });
  }
  return list;
}

