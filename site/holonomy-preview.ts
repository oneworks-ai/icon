import type { OneWorksIconMode } from '../src/types.js'

import { createHolonomyLoop, createSphericalPoint } from './holonomy-geometry.js'
import type { HolonomyLoop, HolonomyVector } from './holonomy-geometry.js'

const CANVAS_SIZE = 1024
const CENTER = CANVAS_SIZE / 2
const SPHERE_RADIUS = 304
const FULLSCREEN_ICON_SCALE = 0.68

export interface HolonomyPreviewOptions {
  active: boolean
  background: boolean
  fullscreen: boolean
  mode: OneWorksIconMode
  motion: boolean
  random: boolean
  seed: string
  shadow: boolean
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

interface Projection {
  project: (point: HolonomyVector) => ProjectedPoint
  rotate: (point: HolonomyVector) => HolonomyVector
}

export interface HolonomyPalette {
  accent: string
  background: string
  groundFade: readonly [string, string, string]
  gridBack: string
  gridFront: string
  pathStops: readonly (readonly [number, string])[]
  shadowColor: string
  shadowFill: string
  sphereEdge: string
}

const DARK_HOLO_PALETTE: HolonomyPalette = {
  accent: '#FFFFFF',
  background: '#000000',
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
  shadowColor: 'rgba(0, 0, 0, .72)',
  shadowFill: 'rgba(0, 0, 0, .45)',
  sphereEdge: 'rgba(255, 255, 255, .28)'
}

const LIGHT_HOLO_PALETTE: HolonomyPalette = {
  accent: '#111111',
  background: '#FFFFFF',
  groundFade: [
    'rgba(0, 0, 0, 0)',
    'rgba(0, 0, 0, .14)',
    'rgba(0, 0, 0, .3)'
  ],
  gridBack: 'rgba(0, 0, 0, .2)',
  gridFront: 'rgba(0, 0, 0, .5)',
  pathStops: [
    [0, '#111827'],
    [0.2, '#008F9E'],
    [0.46, '#6046E8'],
    [0.7, '#D63FB2'],
    [0.88, '#D88B18'],
    [1, '#111827']
  ],
  shadowColor: 'rgba(0, 0, 0, .2)',
  shadowFill: 'rgba(0, 0, 0, .1)',
  sphereEdge: 'rgba(0, 0, 0, .36)'
}

export const resolveHolonomyPalette = (mode: OneWorksIconMode): HolonomyPalette =>
  mode === 'dark' ? DARK_HOLO_PALETTE : LIGHT_HOLO_PALETTE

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
  const sphereRotation = options.motion ? time / 18000 * Math.PI * 2 : 0
  const projection = createProjection(camera, sphereRotation)
  const pathStroke = createPathGradient(context, palette, time, options.motion)

  context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  backdropContext.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  drawBackground(backdropContext, palette, options)
  drawGroundGrid(backdropContext, palette, options.fullscreen ? FULLSCREEN_ICON_SCALE : 1)
  drawGroundShadow(context, palette, options)

  const grid = createSphereGrid(projection)
  drawCurveCollection(context, grid, false, palette.gridBack, 1.45, [9, 13])
  drawCurveCollection(context, grid, true, palette.gridFront, 2.15)
  drawHolonomyPath(context, loop, projection, pathStroke)
  drawPathVertices(context, loop.vertices, projection, palette)
  drawSphereEdge(context, palette)
}

const drawBackground = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  options: HolonomyPreviewOptions
): void => {
  if (!options.background) return
  context.fillStyle = palette.background
  context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
}

const createPathGradient = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  time: number,
  motion: boolean
): CanvasGradient => {
  const rotation = motion ? time / 9000 * Math.PI * 2 : 0
  const gradient = context.createConicGradient(rotation, CENTER, CENTER)
  for (const [offset, color] of palette.pathStops) gradient.addColorStop(offset, color)
  return gradient
}

const drawGroundGrid = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  gravityScale: number
): void => {
  const horizonY = 650
  const clipTop = 740
  const nearY = CANVAS_SIZE + 64
  const lateralExtent = 30
  const wellCenterY = CENTER + SPHERE_RADIUS * gravityScale
  const wellRadiusX = 240 * gravityScale
  const wellRadiusY = 112 * gravityScale
  const projectGroundPoint = (lateral: number, depth: number): readonly [number, number] => {
    const perspective = 1 / (1 + depth * 0.34)
    const flatX = CENTER + lateral * 88 * perspective
    const flatY = horizonY + (nearY - horizonY) * perspective
    const gravityFalloff = Math.exp(-(
      (flatX - CENTER) * (flatX - CENTER) / (wellRadiusX * wellRadiusX)
      + (flatY - wellCenterY) * (flatY - wellCenterY) / (wellRadiusY * wellRadiusY)
    ))
    const bend = 168 * gravityScale * gravityFalloff
    return [
      flatX,
      flatY + bend
    ]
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
      if (sample === 0) context.moveTo(point[0], point[1])
      else context.lineTo(point[0], point[1])
    }
  }
  for (let depth = 0; depth <= 30; depth += 1) {
    for (let sample = 0; sample <= 240; sample += 1) {
      const point = projectGroundPoint(
        -lateralExtent + sample / 240 * lateralExtent * 2,
        depth
      )
      if (sample === 0) context.moveTo(point[0], point[1])
      else context.lineTo(point[0], point[1])
    }
  }
  context.strokeStyle = groundFade
  context.lineWidth = 1.5
  context.stroke()
  context.restore()
}

const drawGroundShadow = (
  context: CanvasRenderingContext2D,
  palette: HolonomyPalette,
  options: HolonomyPreviewOptions
): void => {
  if (!options.shadow) return
  context.save()
  context.beginPath()
  context.ellipse(CENTER, 794, 232, 48, 0, 0, Math.PI * 2)
  context.fillStyle = palette.shadowFill
  context.shadowBlur = 42
  context.shadowColor = palette.shadowColor
  context.fill()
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
  stroke: string | CanvasGradient
): void => {
  const points = loop.samples.map(sample => projection.project(sample.point))
  context.save()
  context.strokeStyle = stroke
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = 9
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
  palette: HolonomyPalette
): void => {
  for (const vertex of vertices) {
    const point = projection.project(vertex)
    context.save()
    context.beginPath()
    context.arc(point.x, point.y, 8, 0, Math.PI * 2)
    context.fillStyle = palette.accent
    context.fill()
    context.restore()
  }
}
