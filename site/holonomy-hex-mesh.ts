import type { HolonomyVector } from './holonomy-geometry.js'

export interface HolonomyHexCell {
  center: HolonomyVector
  corners: readonly HolonomyVector[]
}

export const HOLONOMY_GOLDBERG_FREQUENCY = 6

const ICOSAHEDRON_RATIO = (1 + Math.sqrt(5)) / 2

const ICOSAHEDRON_VERTICES: readonly HolonomyVector[] = ([
  [-1, ICOSAHEDRON_RATIO, 0],
  [1, ICOSAHEDRON_RATIO, 0],
  [-1, -ICOSAHEDRON_RATIO, 0],
  [1, -ICOSAHEDRON_RATIO, 0],
  [0, -1, ICOSAHEDRON_RATIO],
  [0, 1, ICOSAHEDRON_RATIO],
  [0, -1, -ICOSAHEDRON_RATIO],
  [0, 1, -ICOSAHEDRON_RATIO],
  [ICOSAHEDRON_RATIO, 0, -1],
  [ICOSAHEDRON_RATIO, 0, 1],
  [-ICOSAHEDRON_RATIO, 0, -1],
  [-ICOSAHEDRON_RATIO, 0, 1]
] as const).map(vector => normalize(vector))

const ICOSAHEDRON_FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
] as const

export const createHolonomyHexMesh = (frequency = 6): readonly HolonomyHexCell[] => {
  if (!Number.isInteger(frequency) || frequency < 1) {
    throw new Error('Holonomy hex mesh frequency must be a positive integer')
  }

  const vertices: HolonomyVector[] = []
  const vertexByPosition = new Map<string, number>()
  const triangleCenters: HolonomyVector[] = []
  const incidentTriangles: number[][] = []

  const registerVertex = (point: HolonomyVector): number => {
    const normalized = normalize(point)
    const key = normalized.map(value => value.toFixed(8)).join(':')
    const existing = vertexByPosition.get(key)
    if (existing != null) return existing
    const index = vertices.length
    vertices.push(normalized)
    incidentTriangles.push([])
    vertexByPosition.set(key, index)
    return index
  }

  const registerTriangle = (indices: readonly [number, number, number]): void => {
    const first = vertices[indices[0]]
    const second = vertices[indices[1]]
    const third = vertices[indices[2]]
    if (first == null || second == null || third == null) return
    const triangleIndex = triangleCenters.length
    triangleCenters.push(normalize(add(add(first, second), third)))
    for (const vertexIndex of indices) incidentTriangles[vertexIndex]?.push(triangleIndex)
  }

  for (const face of ICOSAHEDRON_FACES) {
    const first = ICOSAHEDRON_VERTICES[face[0]]
    const second = ICOSAHEDRON_VERTICES[face[1]]
    const third = ICOSAHEDRON_VERTICES[face[2]]
    if (first == null || second == null || third == null) continue
    const rows: number[][] = []
    for (let row = 0; row <= frequency; row += 1) {
      const indices: number[] = []
      for (let column = 0; column <= frequency - row; column += 1) {
        const firstWeight = (frequency - row - column) / frequency
        const secondWeight = row / frequency
        const thirdWeight = column / frequency
        indices.push(registerVertex(add(
          add(scale(first, firstWeight), scale(second, secondWeight)),
          scale(third, thirdWeight)
        )))
      }
      rows.push(indices)
    }

    for (let row = 0; row < frequency; row += 1) {
      for (let column = 0; column < frequency - row; column += 1) {
        const current = rows[row]
        const next = rows[row + 1]
        const topLeft = current?.[column]
        const bottomLeft = next?.[column]
        const topRight = current?.[column + 1]
        if (topLeft == null || bottomLeft == null || topRight == null) continue
        registerTriangle([topLeft, bottomLeft, topRight])
        const bottomRight = next?.[column + 1]
        if (bottomRight != null) registerTriangle([bottomLeft, bottomRight, topRight])
      }
    }
  }

  return vertices.map((center, vertexIndex) => {
    const reference: HolonomyVector = Math.abs(center[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const tangentX = normalize(cross(reference, center))
    const tangentY = cross(center, tangentX)
    const corners = (incidentTriangles[vertexIndex] ?? [])
      .map(index => triangleCenters[index])
      .filter((point): point is HolonomyVector => point != null)
      .sort((left, right) => tangentAngle(left, tangentX, tangentY)
        - tangentAngle(right, tangentX, tangentY))
    return { center, corners }
  })
}

const tangentAngle = (
  point: HolonomyVector,
  tangentX: HolonomyVector,
  tangentY: HolonomyVector
): number => Math.atan2(dot(point, tangentY), dot(point, tangentX))


const add = (left: HolonomyVector, right: HolonomyVector): HolonomyVector => [
  left[0] + right[0],
  left[1] + right[1],
  left[2] + right[2]
]

const scale = (vector: HolonomyVector, amount: number): HolonomyVector => [
  vector[0] * amount,
  vector[1] * amount,
  vector[2] * amount
]

const dot = (left: HolonomyVector, right: HolonomyVector): number =>
  left[0] * right[0] + left[1] * right[1] + left[2] * right[2]

const cross = (left: HolonomyVector, right: HolonomyVector): HolonomyVector => [
  left[1] * right[2] - left[2] * right[1],
  left[2] * right[0] - left[0] * right[2],
  left[0] * right[1] - left[1] * right[0]
]

function normalize(vector: HolonomyVector): HolonomyVector {
  const length = Math.hypot(vector[0], vector[1], vector[2]) || 1
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}
