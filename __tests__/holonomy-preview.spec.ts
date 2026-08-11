import { describe, expect, it } from 'vitest'

import {
  normalizeHolonomyFlatAccent,
  normalizeHolonomyPreviewStyle,
  resolveHolonomyFlatAccentColor,
  resolveHolonomyFlatGreenField,
  resolveHolonomyPalette
} from '../site/holonomy-preview.js'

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
    expect(light.flatSphere).toBe('#3F873F')
    expect(dark.flatSphere).toBe('#3F873F')
  })

  it('normalizes the three supported visual styles', () => {
    expect(normalizeHolonomyPreviewStyle('solid')).toBe('solid')
    expect(normalizeHolonomyPreviewStyle('flat')).toBe('flat')
    expect(normalizeHolonomyPreviewStyle('wireframe')).toBe('wireframe')
    expect(normalizeHolonomyPreviewStyle('unknown')).toBe('wireframe')
  })

  it('normalizes flat triangle accent variants', () => {
    expect(normalizeHolonomyFlatAccent('mint')).toBe('mint')
    expect(normalizeHolonomyFlatAccent('ivory')).toBe('ivory')
    expect(normalizeHolonomyFlatAccent('white')).toBe('white')
    expect(normalizeHolonomyFlatAccent('unknown')).toBe('ink')
  })

  it('keeps the flat path legible on transparent light and dark surfaces', () => {
    expect(resolveHolonomyFlatAccentColor('ink', 'dark')).toBe('#DCEFD5')
    expect(resolveHolonomyFlatAccentColor('ink', 'light')).toBe('#173A1A')
  })

  it('makes the lower-right flat sphere field darker than the upper-left', () => {
    const lowerRight = resolveHolonomyFlatGreenField(0.6, -0.6, 0.53)
    const upperLeft = resolveHolonomyFlatGreenField(-0.6, 0.6, 0.53)

    expect(lowerRight).toBeLessThan(upperLeft)
    expect(upperLeft - lowerRight).toBeGreaterThan(0.7)
  })
})
