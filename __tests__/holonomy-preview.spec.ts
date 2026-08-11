import { describe, expect, it } from 'vitest'

import { resolveHolonomyPalette } from '../site/holonomy-preview.js'

describe('Holonomy preview palette', () => {
  it('uses an authored high-contrast palette for each appearance', () => {
    const light = resolveHolonomyPalette('light')
    const dark = resolveHolonomyPalette('dark')

    expect(light.background).toBe('#FFFFFF')
    expect(light.accent).toBe('#111111')
    expect(light.gridFront).toContain('0, 0, 0')
    expect(light.pathStops[0]?.[1]).not.toBe('#FFFFFF')

    expect(dark.background).toBe('#000000')
    expect(dark.accent).toBe('#FFFFFF')
    expect(dark.gridFront).toContain('255, 255, 255')
    expect(dark.pathStops[0]?.[1]).toBe('#FFFFFF')
  })
})
