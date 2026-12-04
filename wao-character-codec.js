// Compact position and index streams are only decoded the first time a cast member is drawn.
function streamReader(streams, ArrayType) {
  const cache = [];
  function read(index) {
    if (cache[index]) return cache[index];
    const [parent, stride, count, encoded] = streams[index];
    const base = parent < 0 ? null : read(parent);
    const input = atob(encoded);
    const values = new ArrayType(count);
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      let next = input.charCodeAt(cursor++);
      let value = next & 127;
      for (let shift = 7; next & 128; shift += 7) {
        next = input.charCodeAt(cursor++);
        value |= (next & 127) << shift;
      }
      const previous = stride && i >= stride ? values[i - stride] - (base?.[i - stride] ?? 0) : 0;
      values[i] = (value >>> 1 ^ -(value & 1)) + previous + (base?.[i] ?? 0);
    }
    cache[index] = values;
    return values;
  }
  return read;
}

export function meshGeometry([points, triangles], draws) {
  const vertices = streamReader(points, Int16Array);
  const indices = streamReader(triangles, Uint16Array);
  return draws.map(([vertexId, indexId]) => ({
    get vertices() { return vertices(vertexId); },
    get indices() { return indices(indexId); },
    normals:null,
  }));
}
