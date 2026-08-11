import { describe, expect, it } from 'vitest'

import { createHolonomyLoop, dotHolonomyVectors } from '../site/holonomy-geometry.js'

describe('Holonomy sphere geometry', () => {
  it('anchors one vertex at the north pole and two on the equator', () => {
    const { vertices } = createHolonomyLoop()

    expect(vertices).toHaveLength(3)
    expect(vertices[0]).toEqual([0, 1, 0])
    expect(vertices[1]?.[1]).toBeCloseTo(0, 12)
    expect(vertices[2]?.[1]).toBeCloseTo(0, 12)
    expect(dotHolonomyVectors(vertices[1] ?? [1, 0, 0], vertices[2] ?? [0, 0, 1])).toBeCloseTo(0, 12)
  })

  it('builds a closed spherical path with unit points and tangent vectors', () => {
    const loop = createHolonomyLoop()
    const first = loop.samples[0]
    const last = loop.samples.at(-1)

    expect(first).toBeDefined()
    expect(last).toBeDefined()
    expect(last?.point).toEqual(first?.point)
    for (const sample of loop.samples) {
      expect(Math.hypot(...sample.point)).toBeCloseTo(1, 8)
      expect(dotHolonomyVectors(sample.point, sample.transported)).toBeCloseTo(0, 8)
    }
  })

  it('returns to the anchor with a measurable holonomy rotation', () => {
    const loop = createHolonomyLoop()
    const anchor = loop.samples[0]

    expect(anchor).toBeDefined()
    expect(Math.abs(loop.holonomyAngle)).toBeGreaterThan(0.2)
    expect(Math.abs(loop.holonomyAngle)).toBeLessThan(Math.PI)
    expect(dotHolonomyVectors(anchor?.point ?? [0, 0, 1], loop.returnedVector)).toBeCloseTo(0, 8)
    expect(dotHolonomyVectors(loop.initialVector, loop.returnedVector)).not.toBeCloseTo(1, 2)
  })
})
