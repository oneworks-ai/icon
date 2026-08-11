export type HolonomyVector = readonly [number, number, number]

export interface HolonomyPathSample {
  point: HolonomyVector
  progress: number
  tangent: HolonomyVector
  transported: HolonomyVector
}

export interface HolonomyLoop {
  holonomyAngle: number
  initialVector: HolonomyVector
  returnedVector: HolonomyVector
  samples: readonly HolonomyPathSample[]
  vertices: readonly HolonomyVector[]
}

const EPSILON = 1e-8

export const addHolonomyVectors = (
  left: HolonomyVector,
  right: HolonomyVector
): HolonomyVector => [
  left[0] + right[0],
  left[1] + right[1],
  left[2] + right[2]
]

export const scaleHolonomyVector = (
  vector: HolonomyVector,
  scale: number
): HolonomyVector => [vector[0] * scale, vector[1] * scale, vector[2] * scale]

export const dotHolonomyVectors = (
  left: HolonomyVector,
  right: HolonomyVector
): number => left[0] * right[0] + left[1] * right[1] + left[2] * right[2]

export const crossHolonomyVectors = (
  left: HolonomyVector,
  right: HolonomyVector
): HolonomyVector => [
  left[1] * right[2] - left[2] * right[1],
  left[2] * right[0] - left[0] * right[2],
  left[0] * right[1] - left[1] * right[0]
]

export const normalizeHolonomyVector = (
  vector: HolonomyVector
): HolonomyVector => {
  const length = Math.hypot(vector[0], vector[1], vector[2]) || 1
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}

export const createSphericalPoint = (
  latitude: number,
  longitude: number
): HolonomyVector => {
  const latitudeRadius = Math.cos(latitude)
  return [
    latitudeRadius * Math.cos(longitude),
    Math.sin(latitude),
    latitudeRadius * Math.sin(longitude)
  ]
}

export const slerpHolonomyVector = (
  start: HolonomyVector,
  end: HolonomyVector,
  amount: number
): HolonomyVector => {
  const angle = Math.acos(clamp(dotHolonomyVectors(start, end), -1, 1))
  if (angle < EPSILON) return start
  const denominator = Math.sin(angle)
  const startScale = Math.sin((1 - amount) * angle) / denominator
  const endScale = Math.sin(amount * angle) / denominator
  return normalizeHolonomyVector(addHolonomyVectors(
    scaleHolonomyVector(start, startScale),
    scaleHolonomyVector(end, endScale)
  ))
}

export const tangentToward = (
  point: HolonomyVector,
  target: HolonomyVector
): HolonomyVector =>
  normalizeHolonomyVector(addHolonomyVectors(
    target,
    scaleHolonomyVector(point, -dotHolonomyVectors(point, target))
  ))

export const parallelTransportHolonomyVector = (
  vector: HolonomyVector,
  start: HolonomyVector,
  end: HolonomyVector
): HolonomyVector => {
  const axisValue = crossHolonomyVectors(start, end)
  const axisLength = Math.hypot(axisValue[0], axisValue[1], axisValue[2])
  if (axisLength < EPSILON) return vector

  const axis = scaleHolonomyVector(axisValue, 1 / axisLength)
  const angle = Math.atan2(axisLength, clamp(dotHolonomyVectors(start, end), -1, 1))
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  const rotated = addHolonomyVectors(
    addHolonomyVectors(
      scaleHolonomyVector(vector, cosine),
      scaleHolonomyVector(crossHolonomyVectors(axis, vector), sine)
    ),
    scaleHolonomyVector(axis, dotHolonomyVectors(axis, vector) * (1 - cosine))
  )
  const tangent = addHolonomyVectors(
    rotated,
    scaleHolonomyVector(end, -dotHolonomyVectors(rotated, end))
  )
  return normalizeHolonomyVector(tangent)
}

export const createHolonomyLoop = (
  longitudeOffset = 0,
  segmentsPerEdge = 36
): HolonomyLoop => {
  const vertices = [
    [0, 1, 0] as const,
    createSphericalPoint(0, Math.PI / 4 + longitudeOffset),
    createSphericalPoint(0, Math.PI * 3 / 4 + longitudeOffset)
  ] as const
  const points: HolonomyVector[] = []

  for (let edge = 0; edge < vertices.length; edge += 1) {
    const start = vertices[edge]
    const end = vertices[(edge + 1) % vertices.length]
    if (start == null || end == null) continue
    for (let step = 0; step < segmentsPerEdge; step += 1) {
      points.push(slerpHolonomyVector(start, end, step / segmentsPerEdge))
    }
  }
  const startPoint = points[0]
  const nextPoint = points[1]
  if (startPoint == null || nextPoint == null) throw new Error('Holonomy loop requires path samples')
  points.push(startPoint)

  const initialVector = tangentToward(startPoint, nextPoint)
  const transportedVectors: HolonomyVector[] = [initialVector]
  let transported = initialVector
  for (let index = 1; index < points.length; index += 1) {
    const previousPoint = points[index - 1]
    const point = points[index]
    if (previousPoint == null || point == null) continue
    transported = parallelTransportHolonomyVector(transported, previousPoint, point)
    transportedVectors.push(transported)
  }

  const samples = points.map((point, index): HolonomyPathSample => {
    const next = points[index + 1] ?? nextPoint
    return {
      point,
      progress: index / (points.length - 1),
      tangent: tangentToward(point, next),
      transported: transportedVectors[index] ?? transported
    }
  })
  const returnedVector = transportedVectors.at(-1) ?? transported
  const holonomyAngle = Math.atan2(
    dotHolonomyVectors(crossHolonomyVectors(initialVector, returnedVector), startPoint),
    clamp(dotHolonomyVectors(initialVector, returnedVector), -1, 1)
  )

  return { holonomyAngle, initialVector, returnedVector, samples, vertices }
}

const clamp = (value: number, minimum: number, maximum: number): number => Math.min(maximum, Math.max(minimum, value))
