import type { OneWorksIconMode } from '../src/types.js'

import { createHolonomyLoop, createSphericalPoint } from './holonomy-geometry.js'
import type { HolonomyLoop, HolonomyVector } from './holonomy-geometry.js'
import {
  createHolonomyHexMesh,
  HOLONOMY_GOLDBERG_FREQUENCY
} from './holonomy-hex-mesh.js'

const CANVAS_SIZE = 1024
const CENTER = CANVAS_SIZE / 2
const SPHERE_RADIUS = 369
const GROUND_WELL_CENTER_RADIUS = 292
const FULLSCREEN_ICON_SCALE = 0.561

export const HOLONOMY_PREVIEW_STYLES = ['wireframe', 'solid', 'flat'] as const
export type HolonomyPreviewStyle = typeof HOLONOMY_PREVIEW_STYLES[number]

export const HOLONOMY_FLAT_ACCENTS = ['ink', 'mint', 'ivory', 'white'] as const
export type HolonomyFlatAccent = typeof HOLONOMY_FLAT_ACCENTS[number]

export const normalizeHolonomyPreviewStyle = (value: unknown): HolonomyPreviewStyle =>
  value === 'solid' || value === 'flat' ? value : 'wireframe'

export const normalizeHolonomyFlatAccent = (value: unknown): HolonomyFlatAccent =>
  value === 'mint' || value === 'ivory' || value === 'white' ? value : 'ink'

export const resolveHolonomyFlatGreenField = (
  normalX: number,
  normalY: number,
  normalZ: number
): number => {
  const legendreP2 = (3 * normalZ * normalZ - 1) / 2
  return Math.min(1, Math.max(0, 0.5 - 0.38 * normalX + 0.38 * normalY + 0.08 * legendreP2))
}

export interface HolonomyPreviewOptions {
  active: boolean
  background: boolean
  flatAccent: HolonomyFlatAccent
  fullscreen: boolean
  mode: OneWorksIconMode
  motion: boolean
  random: boolean
  seed: string
  shadow: boolean
  style: HolonomyPreviewStyle
}

export interface HolonomyPreviewHandle {
  canvas: HTMLCanvasElement
  destroy: () => void
  redraw: () => void
  update: (options: Partial<HolonomyPreviewOptions>) => void
}

interface Camera {
  pitch: number
  roll: number
  yaw: number
}

interface ProjectedPoint {
  depth: number
  x: number
  y: number
}

interface ProjectedGroundPoint {
  potential: number
  x: number
  y: number
}

interface Projection {
  project: (point: HolonomyVector) => ProjectedPoint
  rotate: (point: HolonomyVector) => HolonomyVector
}

export interface HolonomyPalette {
  accent: string
  background: string
  flatGroundAlpha: readonly [number, number, number]
  flatGroundColor: readonly [number, number, number]
  flatSphere: string
  groundFade: readonly [string, string, string]
  gridBack: string
  gridFront: string
  pathStops: readonly (readonly [number, string])[]
  solidGroundAlpha: number
  solidGroundBaseAlpha: number
  solidPathStops: readonly (readonly [number, string])[]
  sphereEdge: string
}

const DARK_HOLO_PALETTE: HolonomyPalette = {
  accent: '#FFFFFF',
  background: '#000000',
  flatGroundAlpha: [0.11, 0.2, 0.34],
  flatGroundColor: [63, 135, 63],
  flatSphere: '#3F873F',
  groundFade: [
    'rgba(255, 255, 255, 0)',
    'rgba(255, 255, 255, .13)',
    'rgba(255, 255, 255, .28)'
  ],
  gridBack: '#343434',
  gridFront: 'rgba(255, 255, 255, .38)',
  pathStops: [
    [0, '#FFFFFF'],
    [0.2, '#69F6FF'],
    [0.46, '#8170FF'],
    [0.7, '#FF70DD'],
    [0.88, '#FFD276'],
    [1, '#FFFFFF']
  ],
  solidGroundAlpha: 0.26,
  solidGroundBaseAlpha: 0.08,
  solidPathStops: [
    [0, '#F2FFFF'],
    [0.25, '#B9E8EA'],
    [0.55, '#75BEC5'],
    [0.8, '#A1D7DA'],
    [1, '#F2FFFF']
  ],
  sphereEdge: 'rgba(255, 255, 255, .28)'
}

const LIGHT_HOLO_PALETTE: HolonomyPalette = {
  accent: '#111111',
  background: '#FFFFFF',
  flatGroundAlpha: [0.08, 0.14, 0.24],
  flatGroundColor: [63, 135, 63],
  flatSphere: '#3F873F',
  groundFade: [
    'rgba(0, 0, 0, 0)',
    'rgba(0, 0, 0, .14)',
    'rgba(0, 0, 0, .3)'
  ],
  gridBack: 'rgba(0, 0, 0, .2)',
  gridFront: 'rgba(0, 0, 0, .5)',
  pathStops: [
    [0, '#3B82F6'],
    [0.2, '#12CFE0'],
    [0.46, '#8B5CFF'],
    [0.7, '#F04FC8'],
    [0.88, '#FFB52E'],
    [1, '#3B82F6']
  ],
  solidGroundAlpha: 0.16,
  solidGroundBaseAlpha: 0.055,
  solidPathStops: [
    [0, '#123E49'],
    [0.25, '#1D6674'],
    [0.55, '#3A94A0'],
    [0.8, '#246F7C'],
    [1, '#123E49']
  ],
  sphereEdge: 'rgba(0, 0, 0, .36)'
}

const COOL_FIELD_COLOR_STOPS = [
  [0, 34, 36, 39],
  [0.25, 59, 64, 68],
  [0.5, 91, 99, 104],
  [0.75, 150, 159, 164],
  [1, 232, 237, 239]
] as const

const FLAT_NODE_GREEN_STOPS = [
  '#173A1A',
  '#2C6B30',
  '#3F873F',
  '#52A044',
  '#6ABF4B'
] as const
const FLAT_HEX_MESH = createHolonomyHexMesh(HOLONOMY_GOLDBERG_FREQUENCY)

const FLAT_ACCENT_COLORS: Record<HolonomyFlatAccent, {
  darkLine: string
  lightLine: string
}> = {
  ink: { darkLine: '#DCEFD5', lightLine: '#173A1A' },
  mint: { darkLine: '#C8E6BD', lightLine: '#173A1A' },
  ivory: { darkLine: '#E8EEE5', lightLine: '#173A1A' },
  white: { darkLine: '#FFFFFF', lightLine: '#173A1A' }
}

const solidSphereCache = new Map<OneWorksIconMode, HTMLCanvasElement>()

export const resolveHolonomyPalette = (mode: OneWorksIconMode): HolonomyPalette =>
  mode === 'dark' ? DARK_HOLO_PALETTE : LIGHT_HOLO_PALETTE

export const resolveHolonomyFlatAccentColor = (
  accent: HolonomyFlatAccent,
  mode: OneWorksIconMode
): string =>
  mode === 'dark'
    ? FLAT_ACCENT_COLORS[accent].darkLine
    : FLAT_ACCENT_COLORS[accent].lightLine

export const mountHolonomyPreview = (
  host: HTMLElement,
  initialOptions: HolonomyPreviewOptions
): HolonomyPreviewHandle => {
  const loader = document.createElement('div')
  loader.className = 'holonomyLoader'
  loader.style.setProperty('--holonomy-fullscreen-size', `${FULLSCREEN_ICON_SCALE * 100}vmin`)
  const backdropCanvas = document.createElement('canvas')
  backdropCanvas.className = 'holonomyBackdropCanvas'
  backdropCanvas.width = CANVAS_SIZE
  backdropCanvas.height = CANVAS_SIZE
  const canvas = document.createElement('canvas')
  canvas.className = 'holonomyCanvas'
  canvas.width = CANVAS_SIZE
  canvas.height = CANVAS_SIZE
  loader.append(backdropCanvas, canvas)
  host.replaceChildren(loader)

  const backdropContext = backdropCanvas.getContext('2d')
  const context = canvas.getContext('2d')
  const exportCanvas = document.createElement('canvas')
  exportCanvas.width = CANVAS_SIZE
  exportCanvas.height = CANVAS_SIZE
  const exportContext = exportCanvas.getContext('2d')
  if (backdropContext == null) throw new Error('Holonomy preview requires a backdrop canvas context')
  if (context == null) throw new Error('Holonomy preview requires a 2D canvas context')
  if (exportContext == null) throw new Error('Holonomy preview requires an export canvas context')

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let options = { ...initialOptions }
  let loop = createHolonomyLoop()
  const camera = createCamera()
  let animationFrame: number | null = null

  const shouldAnimate = (): boolean => options.active && options.motion && !reducedMotion.matches

  const syncClasses = (): void => {
    loader.classList.toggle('mode-dark', options.mode === 'dark')
    loader.classList.toggle('mode-light', options.mode === 'light')
    loader.classList.toggle('no-bg', !options.background)
    loader.classList.toggle('no-shadow', !options.shadow)
    loader.classList.toggle('style-flat', options.style === 'flat')
    loader.classList.toggle('style-solid', options.style === 'solid')
    loader.classList.toggle('style-wireframe', options.style === 'wireframe')
  }

  const draw = (time: number): void => {
    drawHolonomyFrame(context, backdropContext, loop, camera, options, time)
    exportContext.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    exportContext.drawImage(backdropCanvas, 0, 0)
    exportContext.drawImage(canvas, 0, 0)
  }

  const animate = (time: number): void => {
    draw(time)
    animationFrame = shouldAnimate() ? window.requestAnimationFrame(animate) : null
  }

  const syncAnimation = (): void => {
    if (animationFrame != null) {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = null
    }
    syncClasses()
    if (shouldAnimate()) animationFrame = window.requestAnimationFrame(animate)
    else draw(performance.now())
  }

  const handleReducedMotionChange = (): void => syncAnimation()
  reducedMotion.addEventListener('change', handleReducedMotionChange)
  syncAnimation()

  return {
    canvas: exportCanvas,
    destroy: () => {
      if (animationFrame != null) window.cancelAnimationFrame(animationFrame)
      reducedMotion.removeEventListener('change', handleReducedMotionChange)
      loader.remove()
    },
    redraw: () => draw(performance.now()),
    update: (nextOptions) => {
      const previousSeed = options.seed
      const previousRandom = options.random
      options = { ...options, ...nextOptions }
      if (options.seed !== previousSeed || options.random !== previousRandom) {
        loop = createHolonomyLoop()
      }
      syncAnimation()
    }
  }
}

const createCamera = (): Camera => ({
  pitch: Math.PI / 6,
  roll: 0,
  yaw: 0
})

const drawHolonomyFrame = (
  context: CanvasRenderingContext2D,
  backdropContext: CanvasRenderingContext2D,
  loop: HolonomyLoop,
  camera: Camera,
  options: HolonomyPreviewOptions,
  time: number
): void => {
  const palette = resolveHolonomyPalette(options.mode)
  const flatAccent = resolveHolonomyFlatAccentColor(options.flatAccent, options.mode)
  const sphereRotation = options.motion ? time / 18000 * Math.PI * 2 : 0
  const projection = createProjection(camera, sphereRotation)
  const pathStroke = createPathStroke(
    context,
    palette,
    options.style,
    flatAccent,
    time,
    options.motion
  )

  context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  backdropContext.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  drawBackground(backdropContext, palette, options)
  if (options.background) {
    drawGroundGrid(
      backdropContext,
      palette,
      options.fullscreen ? FULLSCREEN_ICON_SCALE : 1,
      options.style
    )
  }

  if (options.style === 'solid') {
    drawSolidSphere(context, options.mode)
  } else if (options.style === 'flat') {
    drawFlatSphere(context, palette.flatSphere, projection)
  } else {
    const grid = createSphereGrid(projection)
    drawCurveCollection(context, grid, false, palette.gridBack, 1.45, [9, 13])
    drawCurveCollection(context, grid, true, palette.gridFront, 2.15)
  }
  if (options.style !== 'flat') {
    drawHolonomyPath(context, loop, projection, pathStroke)
    drawPathVertices(
      context,
      loop.vertices,
      projection,
      palette,
      options.style,
      flatAccent
    )
  } else {
    drawHolonomyPath(context, loop, projection, flatAccent, 16)
    drawFlatSphereRing(context, flatAccent)
  }
  if (options.style !== 'flat') drawSphereEdge(context, palette)
}

const drawFlatSphere = (
  context: CanvasRenderingContext2D,
  fill: string,
  projection: Projection
): void => {
  context.beginPath()
  context.arc(CENTER, CENTER, SPHERE_RADIUS, 0, Math.PI * 2)
  context.fillStyle = fill
  context.fill()

  context.save()
  context.beginPath()
  context.arc(CENTER, CENTER, SPHERE_RADIUS, 0, Math.PI * 2)
  context.clip()
  for (let cellIndex = 0; cellIndex < FLAT_HEX_MESH.length; cellIndex += 1) {
    const cell = FLAT_HEX_MESH[cellIndex]
    if (cell == null) continue
    const [normalX, normalY, normalZ] = projection.rotate(cell.center)
    if (normalZ < 0) continue
    const field = resolveHolonomyFlatGreenField(normalX, normalY, normalZ)
    const colorIndex = Math.min(
      FLAT_NODE_GREEN_STOPS.length - 1,
      Math.floor(field * FLAT_NODE_GREEN_STOPS.length)
    )
    const corners = cell.corners.map(projection.project)
    context.beginPath()
    for (let index = 0; index < corners.length; index += 1) {
      const point = corners[index]
      if (point == null) continue
      if (index === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    }
    context.closePath()
    context.fillStyle = FLAT_NODE_GREEN_STOPS[colorIndex] ?? fill
    context.fill()
    context.strokeStyle = 'rgba(16, 45, 19, .24)'
    context.lineWidth = 3
    context.stroke()
  }
  context.restore()
}

const drawFlatSphereRing = (
  context: CanvasRenderingContext2D,
  color: string
): void => {
  context.beginPath()
  context.arc(CENTER, CENTER, SPHERE_RADIUS + 18, 0, Math.PI * 2)
  context.strokeStyle = color
  context.lineWidth = 16
  context.stroke()
}

const drawSolidSphere = (
  context: CanvasRenderingContext2D,
  mode: OneWorksIconMode
): void => {
  let sphereCanvas = solidSphereCache.get(mode)
  if (sphereCanvas == null) {
    sphereCanvas = createSolidSphereCanvas(mode)
    solidSphereCache.set(mode, sphereCanvas)
  }
  context.drawImage(sphereCanvas, CENTER - SPHERE_RADIUS, CENTER - SPHERE_RADIUS)
}

const createSolidSphereCanvas = (mode: OneWorksIconMode): HTMLCanvasElement => {
  const diameter = SPHERE_RADIUS * 2
  const canvas = document.createElement('canvas')
  canvas.width = diameter
  canvas.height = diameter
  const context = canvas.getContext('2d')
  if (context == null) throw new Error('Holonomy solid style requires a 2D canvas context')
  const image = context.createImageData(diameter, diameter)

  for (let y = 0; y < diameter; y += 1) {
    for (let x = 0; x < diameter; x += 1) {
      const normalX = (x + 0.5 - SPHERE_RADIUS) / SPHERE_RADIUS
      const normalY = -(y + 0.5 - SPHERE_RADIUS) / SPHERE_RADIUS
      const radialSquared = normalX * normalX + normalY * normalY
      if (radialSquared > 1) continue
      const normalZ = Math.sqrt(1 - radialSquared)
      const legendreP2 = (3 * normalZ * normalZ - 1) / 2
      const field = clamp01(0.5 + 0.25 * normalX - 0.19 * normalY + 0.25 * legendreP2)
      const [baseRed, baseGreen, baseBlue] = sampleCoolFieldColor(field)
      const lambert = Math.max(
        0,
        normalX * -0.43 + normalY * 0.5 + normalZ * 0.75
      )
      const bodyResponse = mode === 'dark' ? 0.38 + 0.3 * lambert : 0.5 + 0.22 * lambert
      const reflectedX = 2 * normalZ * normalX
      const reflectedY = 2 * normalZ * normalY
      const upperReflectionBand = gaussianBand(
        reflectedY - 0.18 + 0.12 * reflectedX,
        0.24
      )
      const lowerReflectionBand = gaussianBand(
        reflectedY + 0.58 - 0.08 * reflectedX,
        0.36
      )
      const fresnel = Math.pow(1 - normalZ, 2.6)
      const environmentResponse = mode === 'dark'
        ? 0.12 + 0.32 * upperReflectionBand + 0.14 * lowerReflectionBand + 0.16 * fresnel
        : 0.06 + 0.2 * upperReflectionBand + 0.08 * lowerReflectionBand + 0.1 * fresnel
      const lighten = mode === 'light' ? 0.08 : 0
      const index = (y * diameter + x) * 4
      image.data[index] = shadeMetalChannel(baseRed, bodyResponse, environmentResponse, 220, lighten)
      image.data[index + 1] = shadeMetalChannel(baseGreen, bodyResponse, environmentResponse, 229, lighten)
      image.data[index + 2] = shadeMetalChannel(baseBlue, bodyResponse, environmentResponse, 232, lighten)
      image.data[index + 3] = Math.round(clamp01((1 - Math.sqrt(radialSquared)) * SPHERE_RADIUS) * 255)
    }
  }

  context.putImageData(image, 0, 0)
  return canvas
}

const sampleCoolFieldColor = (amount: number): readonly [number, number, number] => {
  for (let index = 1; index < COOL_FIELD_COLOR_STOPS.length; index += 1) {
    const previous = COOL_FIELD_COLOR_STOPS[index - 1]
    const next = COOL_FIELD_COLOR_STOPS[index]
    if (previous == null || next == null || amount > next[0]) continue
    const localAmount = (amount - previous[0]) / (next[0] - previous[0])
    return [
      interpolate(previous[1], next[1], localAmount),
      interpolate(previous[2], next[2], localAmount),
      interpolate(previous[3], next[3], localAmount)
    ]
  }
  return [232, 237, 239]
}

const shadeMetalChannel = (
  channel: number,
  bodyResponse: number,
  environmentResponse: number,
  reflectedChannel: number,
  lighten: number
): number => Math.round(
  clamp01(
    (channel / 255 * (1 - lighten) + lighten) * bodyResponse
      + reflectedChannel / 255 * environmentResponse
  ) * 255
)

const gaussianBand = (distance: number, width: number): number =>
  Math.exp(-0.5 * Math.pow(distance / width, 2))

const interpolate = (start: number, end: number, amount: number): number =>
  start + (end - start) * amount

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

const drawBackground = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  options: HolonomyPreviewOptions
): void => {
  if (!options.background) return
  context.fillStyle = palette.background
  context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
}

const createPathStroke = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  style: HolonomyPreviewStyle,
  flatPath: string,
  time: number,
  motion: boolean
): string | CanvasGradient => {
  if (style === 'flat') return flatPath
  const rotation = motion ? time / 9000 * Math.PI * 2 : 0
  const gradient = context.createConicGradient(rotation, CENTER, CENTER)
  const stops = style === 'solid' ? palette.solidPathStops : palette.pathStops
  for (const [offset, color] of stops) gradient.addColorStop(offset, color)
  return gradient
}

const drawGroundGrid = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  gravityScale: number,
  style: HolonomyPreviewStyle
): void => {
  const horizonY = 650
  const clipTop = 740
  const nearY = CANVAS_SIZE + 64
  const lateralExtent = 30
  const wellCenterY = CENTER + GROUND_WELL_CENTER_RADIUS * gravityScale
  const wellRadiusX = 240 * gravityScale
  const wellRadiusY = 112 * gravityScale
  const projectGroundPoint = (lateral: number, depth: number): ProjectedGroundPoint => {
    const perspective = 1 / (1 + depth * 0.34)
    const flatX = CENTER + lateral * 88 * perspective
    const flatY = horizonY + (nearY - horizonY) * perspective
    const gravityFalloff = Math.exp(-(
      (flatX - CENTER) * (flatX - CENTER) / (wellRadiusX * wellRadiusX)
      + (flatY - wellCenterY) * (flatY - wellCenterY) / (wellRadiusY * wellRadiusY)
    ))
    const bend = 168 * gravityScale * gravityFalloff
    return {
      potential: gravityFalloff,
      x: flatX,
      y: flatY + bend
    }
  }
  if (style === 'solid') {
    drawGroundPotentialSurface(
      context,
      projectGroundPoint,
      clipTop,
      palette.solidGroundBaseAlpha,
      palette.solidGroundAlpha
    )
    return
  }
  if (style === 'flat') {
    drawFlatGroundSurface(
      context,
      projectGroundPoint,
      clipTop,
      palette.flatGroundColor,
      palette.flatGroundAlpha
    )
    return
  }
  const groundFade = context.createLinearGradient(0, clipTop, 0, CANVAS_SIZE)
  groundFade.addColorStop(0, palette.groundFade[0])
  groundFade.addColorStop(0.34, palette.groundFade[1])
  groundFade.addColorStop(1, palette.groundFade[2])

  context.save()
  context.beginPath()
  context.rect(0, clipTop, CANVAS_SIZE, CANVAS_SIZE - clipTop)
  context.clip()
  context.beginPath()
  for (let lateral = -lateralExtent; lateral <= lateralExtent; lateral += 1) {
    for (let sample = 0; sample <= 120; sample += 1) {
      const point = projectGroundPoint(lateral, sample / 120 * 30)
      if (sample === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    }
  }
  for (let depth = 0; depth <= 30; depth += 1) {
    for (let sample = 0; sample <= 240; sample += 1) {
      const point = projectGroundPoint(
        -lateralExtent + sample / 240 * lateralExtent * 2,
        depth
      )
      if (sample === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    }
  }
  context.strokeStyle = groundFade
  context.lineWidth = 1.5
  context.stroke()
  context.restore()
}

const drawGroundPotentialSurface = (
  context: CanvasRenderingContext2D,
  project: (lateral: number, depth: number) => ProjectedGroundPoint,
  clipTop: number,
  baseAlpha: number,
  maxAlpha: number
): void => {
  const lateralStep = 1.5
  const depthStep = 1.5
  context.save()
  context.beginPath()
  context.rect(0, clipTop, CANVAS_SIZE, CANVAS_SIZE - clipTop)
  context.clip()

  for (let lateral = -18; lateral < 18; lateral += lateralStep) {
    for (let depth = 0; depth < 24; depth += depthStep) {
      const topLeft = project(lateral, depth)
      const topRight = project(lateral + lateralStep, depth)
      const bottomRight = project(lateral + lateralStep, depth + depthStep)
      const bottomLeft = project(lateral, depth + depthStep)
      const potential = (
        topLeft.potential + topRight.potential
        + bottomRight.potential + bottomLeft.potential
      ) / 4
      const [red, green, blue] = sampleCoolFieldColor(clamp01(0.32 + potential * 0.62))
      context.beginPath()
      context.moveTo(topLeft.x, topLeft.y)
      context.lineTo(topRight.x, topRight.y)
      context.lineTo(bottomRight.x, bottomRight.y)
      context.lineTo(bottomLeft.x, bottomLeft.y)
      context.closePath()
      const alpha = baseAlpha + maxAlpha * Math.pow(potential, 0.6)
      context.fillStyle = `rgba(${Math.round(red)}, ${Math.round(green)}, ${Math.round(blue)}, ${alpha})`
      context.fill()
    }
  }

  context.restore()
}

const drawFlatGroundSurface = (
  context: CanvasRenderingContext2D,
  project: (lateral: number, depth: number) => ProjectedGroundPoint,
  clipTop: number,
  color: readonly [number, number, number],
  alphaLevels: readonly [number, number, number]
): void => {
  const lateralStep = 1.2
  const depthStep = 1.2
  context.save()
  context.beginPath()
  context.rect(0, clipTop, CANVAS_SIZE, CANVAS_SIZE - clipTop)
  context.clip()

  for (let lateral = -18; lateral < 18; lateral += lateralStep) {
    for (let depth = 0; depth < 24; depth += depthStep) {
      const topLeft = project(lateral, depth)
      const topRight = project(lateral + lateralStep, depth)
      const bottomRight = project(lateral + lateralStep, depth + depthStep)
      const bottomLeft = project(lateral, depth + depthStep)
      const potential = (
        topLeft.potential + topRight.potential
        + bottomRight.potential + bottomLeft.potential
      ) / 4
      if (potential < 0.12) continue
      const alpha = potential >= 0.62
        ? alphaLevels[2]
        : potential >= 0.34
        ? alphaLevels[1]
        : alphaLevels[0]
      context.beginPath()
      context.moveTo(topLeft.x, topLeft.y)
      context.lineTo(topRight.x, topRight.y)
      context.lineTo(bottomRight.x, bottomRight.y)
      context.lineTo(bottomLeft.x, bottomLeft.y)
      context.closePath()
      context.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`
      context.fill()
    }
  }

  context.restore()
}

const drawSphereEdge = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette
): void => {
  context.beginPath()
  context.arc(CENTER, CENTER, SPHERE_RADIUS + 2, 0, Math.PI * 2)
  context.strokeStyle = palette.sphereEdge
  context.lineWidth = 2.5
  context.stroke()
}

const createProjection = (camera: Camera, sphereRotation: number): Projection => {
  const rotate = (point: HolonomyVector): HolonomyVector => {
    const sphereCosine = Math.cos(sphereRotation)
    const sphereSine = Math.sin(sphereRotation)
    const sphereX = point[0] * sphereCosine + point[2] * sphereSine
    const sphereZ = -point[0] * sphereSine + point[2] * sphereCosine
    const yawCosine = Math.cos(camera.yaw)
    const yawSine = Math.sin(camera.yaw)
    const yawX = sphereX * yawCosine + sphereZ * yawSine
    const yawZ = -sphereX * yawSine + sphereZ * yawCosine
    const pitchCosine = Math.cos(camera.pitch)
    const pitchSine = Math.sin(camera.pitch)
    const pitchY = point[1] * pitchCosine - yawZ * pitchSine
    const pitchZ = point[1] * pitchSine + yawZ * pitchCosine
    const rollCosine = Math.cos(camera.roll)
    const rollSine = Math.sin(camera.roll)
    return [
      yawX * rollCosine - pitchY * rollSine,
      yawX * rollSine + pitchY * rollCosine,
      pitchZ
    ]
  }
  return {
    project: (point) => {
      const rotated = rotate(point)
      const perspective = 1 + rotated[2] * 0.085
      return {
        depth: rotated[2],
        x: CENTER + rotated[0] * SPHERE_RADIUS * perspective,
        y: CENTER - rotated[1] * SPHERE_RADIUS * perspective
      }
    },
    rotate
  }
}

const createSphereGrid = (projection: Projection): ProjectedPoint[][] => {
  const curves: ProjectedPoint[][] = []
  const latitudes = [-60, -36, -18, 0, 18, 36, 60]
  for (const latitude of latitudes) {
    curves.push(sampleCurve(120, amount =>
      projection.project(createSphericalPoint(
        latitude * Math.PI / 180,
        -Math.PI + amount * Math.PI * 2
      ))))
  }
  for (let longitude = 0; longitude < 12; longitude += 1) {
    curves.push(sampleCurve(72, amount =>
      projection.project(createSphericalPoint(
        -Math.PI / 2 + amount * Math.PI,
        longitude / 12 * Math.PI * 2
      ))))
  }
  return curves
}

const sampleCurve = (
  segments: number,
  sample: (amount: number) => ProjectedPoint
): ProjectedPoint[] =>
  Array.from(
    { length: segments + 1 },
    (_, index) => sample(index / segments)
  )

const drawCurveCollection = (
  context: CanvasRenderingContext2D,
  curves: readonly ProjectedPoint[][],
  front: boolean,
  color: string,
  width: number,
  dash: number[] = []
): void => {
  context.save()
  context.strokeStyle = color
  context.lineWidth = width
  context.setLineDash(dash)
  for (const curve of curves) drawDepthSegments(context, curve, front)
  context.restore()
}

const drawDepthSegments = (
  context: CanvasRenderingContext2D,
  points: readonly ProjectedPoint[],
  front: boolean
): void => {
  context.beginPath()
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]
    const end = points[index]
    if (start == null || end == null) continue
    const isFront = (start.depth + end.depth) / 2 >= 0
    if (isFront !== front) continue
    context.moveTo(start.x, start.y)
    context.lineTo(end.x, end.y)
  }
  context.stroke()
}

const drawHolonomyPath = (
  context: CanvasRenderingContext2D,
  loop: HolonomyLoop,
  projection: Projection,
  stroke: string | CanvasGradient,
  lineWidth = 9
): void => {
  const points = loop.samples.map(sample => projection.project(sample.point))
  context.save()
  context.strokeStyle = stroke
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = lineWidth
  context.beginPath()
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]
    if (point == null) continue
    if (index === 0) context.moveTo(point.x, point.y)
    else context.lineTo(point.x, point.y)
  }
  context.stroke()
  context.restore()
}

const drawPathVertices = (
  context: CanvasRenderingContext2D,
  vertices: readonly HolonomyVector[],
  projection: Projection,
  palette: HolonomyPalette,
  style: HolonomyPreviewStyle,
  flatVertex: string
): void => {
  for (const vertex of vertices) {
    const point = projection.project(vertex)
    context.save()
    context.beginPath()
    context.arc(point.x, point.y, 8, 0, Math.PI * 2)
    context.fillStyle = style === 'flat' ? flatVertex : palette.accent
    context.fill()
    context.restore()
  }
}
