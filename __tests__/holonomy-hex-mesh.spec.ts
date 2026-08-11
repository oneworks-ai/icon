import { describe, expect, it } from 'vitest'

import {
  createHolonomyHexMesh
} from '../site/holonomy-hex-mesh.js'

describe('Holonomy Goldberg sphere mesh', () => {
  it('creates the topologically required pentagons among hexagonal cells', () => {
    const frequency = 3
    const cells = createHolonomyHexMesh(frequency)
    const pentagons = cells.filter(cell => cell.corners.length === 5)
    const hexagons = cells.filter(cell => cell.corners.length === 6)

    expect(cells).toHaveLength(10 * frequency * frequency + 2)
    expect(pentagons).toHaveLength(12)
    expect(hexagons).toHaveLength(cells.length - 12)
  })

  it('keeps every cell center and corner on the unit sphere', () => {
    const cells = createHolonomyHexMesh(2)
    for (const cell of cells) {
      expect(Math.hypot(...cell.center)).toBeCloseTo(1, 8)
      for (const corner of cell.corners) expect(Math.hypot(...corner)).toBeCloseTo(1, 8)
    }
  })

  it('rejects invalid subdivision frequencies', () => {
    expect(() => createHolonomyHexMesh(0)).toThrow(/positive integer/)
    expect(() => createHolonomyHexMesh(1.5)).toThrow(/positive integer/)
  })
})
