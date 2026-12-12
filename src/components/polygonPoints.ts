type Point = [number, number]

const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const coordinate = (value: unknown): number | undefined => {
  if (typeof value === 'string' && !numberPattern.test(value.trim())) return
  if (typeof value !== 'number' && typeof value !== 'string') return
  const number = Number(value)
  if (Number.isFinite(number) && Math.abs(number) <= Number.MAX_SAFE_INTEGER) return number
}

export function parsePolygonPoints(input: unknown): Point[] {
  let values: unknown[]
  if (typeof input === 'string') {
    const source = input.trim()
    if (!source || /^,|,$|,\s*,/.test(source)) return []
    const coordinates = source.split(/\s*,\s*|\s+/)
    if (coordinates.length % 2) return []
    values = []
    for (let i = 0; i < coordinates.length; i += 2) values.push({ X: coordinates[i], Y: coordinates[i + 1] })
  } else if (Array.isArray(input)) {
    values = input
  } else {
    return []
  }

  const points: Point[] = []
  for (const value of values) {
    if (!value || typeof value !== 'object' || !('X' in value) || !('Y' in value)) return []
    const x = coordinate(value.X)
    const y = coordinate(value.Y)
    if (x === undefined || y === undefined) return []
    points.push([x, y])
  }
  return points
}

export function createPolygonPath(input: unknown): string {
  const points = parsePolygonPoints(input)
  if (points.length < 2) return ''
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x},${y}`).join(' ') + ' Z'
}
