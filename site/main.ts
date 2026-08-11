import './styles.css'

import { mountOneWorksIconLoader } from '../src/loader.js'
import {
  DEFAULT_ICON_APPEARANCE,
  DEFAULT_ICON_SEED,
  DEFAULT_ICON_THEME,
  ONEWORKS_ICON_THEMES,
  normalizeIconAppearance,
  normalizeIconTheme
} from '../src/presets.js'
import { createMobiusSvg } from '../src/svg.js'
import type {
  OneWorksIconAppearance,
  OneWorksIconMode,
  OneWorksIconTheme
} from '../src/types.js'

import {
  mountHolonomyPreview,
  normalizeHolonomyFlatAccent,
  normalizeHolonomyPreviewStyle
} from './holonomy-preview.js'
import type {
  HolonomyFlatAccent,
  HolonomyPreviewStyle
} from './holonomy-preview.js'

const PACKAGE_SIZE = 1024
const PACKAGE_MODES = ['light', 'dark'] as const satisfies readonly OneWorksIconMode[]
const PACKAGE_BACKGROUNDS = [
  { label: 'background', value: 'textured' },
  { label: 'transparent', value: 'transparent' }
] as const

type ZipFile = {
  data: Uint8Array
  name: string
}

type IconProduct = 'holonomy' | 'oneworks'

const requireElement = <ElementType extends Element>(selector: string): ElementType => {
  const element = document.querySelector<ElementType>(selector)
  if (element == null) throw new Error(`Missing icon preview element: ${selector}`)
  return element
}

const parseBooleanParam = (value: string | null, fallback: boolean): boolean => {
  if (value === '1' || value === 'true' || value === 'textured' || value === 'solid') return true
  if (value === '0' || value === 'false' || value === 'transparent') return false
  return fallback
}

const normalizeIconProduct = (value: string | null): IconProduct =>
  value === 'holonomy' || value === 'holo' ? 'holonomy' : 'oneworks'

const params = new URLSearchParams(window.location.search)
let product = normalizeIconProduct(params.get('product'))
let appearance = normalizeIconAppearance(params.get('appearance') ?? DEFAULT_ICON_APPEARANCE)
let theme = normalizeIconTheme(params.get('theme') ?? DEFAULT_ICON_THEME)
let holonomyStyle: HolonomyPreviewStyle = normalizeHolonomyPreviewStyle(
  params.get('holonomyStyle') ?? params.get('style')
)
let holonomyFlatAccent: HolonomyFlatAccent = normalizeHolonomyFlatAccent(
  params.get('flatAccent') ?? params.get('triangle')
)
let background = parseBooleanParam(params.get('background') ?? params.get('bg'), true)
let motion = parseBooleanParam(params.get('motion'), true)
let random = parseBooleanParam(params.get('random'), !params.has('seed'))
let shadow = parseBooleanParam(params.get('shadow'), true)
let fullscreen = parseBooleanParam(params.get('fullscreen'), false)
let seed = params.get('seed')?.trim() || DEFAULT_ICON_SEED
let appearanceExpanded = false
let packageDownloadInProgress = false

const previewHost = requireElement<HTMLElement>('[data-icon-preview]')
const holonomyPreviewHost = requireElement<HTMLElement>('[data-holonomy-preview]')
const themeSwitcher = requireElement<HTMLElement>('.themeSwitcher')
const appearanceSwitcher = requireElement<HTMLElement>('.appearanceSwitcher')
const appearanceButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-appearance-option]'))
const themeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-theme-option]'))
const holonomyStyleButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-holonomy-style-option]')
)
const backgroundToggle = requireElement<HTMLInputElement>('[data-background]')
const motionToggle = requireElement<HTMLInputElement>('[data-motion]')
const randomToggle = requireElement<HTMLInputElement>('[data-random]')
const shadowToggle = requireElement<HTMLInputElement>('[data-shadow]')
const productToggle = requireElement<HTMLButtonElement>('[data-product-toggle]')
const githubButton = requireElement<HTMLAnchorElement>('[data-github]')
const fullscreenButton = requireElement<HTMLButtonElement>('[data-fullscreen]')
const completeDownloadButton = requireElement<HTMLButtonElement>('[data-download-all]')
const currentDownloadButton = requireElement<HTMLButtonElement>('[data-download-current]')
const downloadProgress = requireElement<HTMLElement>('.downloadProgress')
const statusMessage = requireElement<HTMLElement>('[data-status]')
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

backgroundToggle.checked = background
motionToggle.checked = motion
randomToggle.checked = random
shadowToggle.checked = shadow

const handle = mountOneWorksIconLoader(previewHost, {
  appearance,
  background: background ? 'textured' : 'transparent',
  canvasClassName: 'mobiusCanvas',
  fullscreen,
  motion: product === 'oneworks' && motion,
  random,
  seed,
  shadow,
  theme
})
seed = handle.seed

const holonomyHandle = mountHolonomyPreview(holonomyPreviewHost, {
  active: product === 'holonomy',
  background,
  flatAccent: holonomyFlatAccent,
  fullscreen,
  mode: appearance === 'light' || appearance === 'dark'
    ? appearance
    : prefersDark.matches
    ? 'dark'
    : 'light',
  motion,
  random,
  seed,
  shadow,
  style: holonomyStyle
})

const modeForAppearance = (): OneWorksIconMode => {
  if (appearance === 'light' || appearance === 'dark') return appearance
  return prefersDark.matches ? 'dark' : 'light'
}

const syncAppearanceSwitcher = (): void => {
  appearanceSwitcher.classList.toggle('is-expanded', appearanceExpanded)
  appearanceSwitcher.setAttribute('aria-expanded', String(appearanceExpanded))
  for (const button of appearanceButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.appearanceOption === appearance))
  }
}

const syncThemeButtons = (): void => {
  for (const button of themeButtons) {
    button.hidden = product !== 'oneworks'
    button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme))
  }
  for (const button of holonomyStyleButtons) {
    button.hidden = product !== 'holonomy'
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.holonomyStyleOption === holonomyStyle)
    )
  }
  themeSwitcher.setAttribute('aria-label', product === 'holonomy' ? 'Holonomy 风格' : 'One Works 主题')
}

const syncPageState = (): void => {
  const mode = modeForAppearance()
  document.body.dataset.uiMode = mode
  document.body.dataset.appearance = appearance
  document.body.dataset.theme = theme
  document.body.dataset.holonomyStyle = holonomyStyle
  document.body.dataset.product = product
  document.body.dataset.renderMode = fullscreen ? 'fullscreen' : 'normal'
  document.documentElement.style.colorScheme = mode
  previewHost.hidden = product !== 'oneworks'
  holonomyPreviewHost.hidden = product !== 'holonomy'
  completeDownloadButton.hidden = product === 'holonomy'
  previewHost.setAttribute('aria-label', `${theme} ${mode} One Works icon`)
  holonomyPreviewHost.setAttribute('aria-label', `${holonomyStyle} ${mode} Holonomy icon`)

  const holonomySelected = product === 'holonomy'
  productToggle.setAttribute('aria-pressed', String(holonomySelected))
  productToggle.setAttribute(
    'aria-label',
    holonomySelected ? '切换到 One Works 图标界面' : '切换到 Holonomy 图标界面'
  )
  productToggle.title = holonomySelected ? 'One Works' : 'Holonomy'
  githubButton.href = holonomySelected
    ? 'https://github.com/oneworks-ai/holonomy'
    : 'https://github.com/oneworks-ai/icon'
  githubButton.setAttribute(
    'aria-label',
    holonomySelected ? '打开 Holonomy GitHub 仓库' : '打开 Icon GitHub 仓库'
  )

  const fullscreenLabel = fullscreen ? '退出全屏渲染模式' : '进入全屏渲染模式'
  fullscreenButton.setAttribute('aria-pressed', String(fullscreen))
  fullscreenButton.setAttribute('aria-label', fullscreenLabel)
  fullscreenButton.title = fullscreen ? '退出全屏渲染' : '进入全屏渲染'

  syncAppearanceSwitcher()
  syncThemeButtons()
}

const syncUrl = (): void => {
  const next = new URL(window.location.href)
  const nextParams = next.searchParams
  nextParams.delete('matrix')
  nextParams.delete('industrial')
  nextParams.delete('bg')
  nextParams.delete('size')
  nextParams.set('product', product)
  nextParams.set('appearance', appearance)
  nextParams.set('theme', theme)
  nextParams.set('holonomyStyle', holonomyStyle)
  nextParams.set('flatAccent', holonomyFlatAccent)
  nextParams.set('background', background ? '1' : '0')
  nextParams.set('motion', motion ? '1' : '0')
  nextParams.set('random', random ? '1' : '0')
  nextParams.set('shadow', shadow ? '1' : '0')
  nextParams.set('fullscreen', fullscreen ? '1' : '0')
  if (random) nextParams.delete('seed')
  else nextParams.set('seed', seed)
  window.history.replaceState(null, '', next)
}

const updatePreview = (): void => {
  handle.update({
    appearance,
    background: background ? 'textured' : 'transparent',
    fullscreen,
    motion: product === 'oneworks' && motion,
    random,
    seed,
    shadow,
    theme
  })
  seed = handle.seed
  holonomyHandle.update({
    active: product === 'holonomy',
    background,
    flatAccent: holonomyFlatAccent,
    fullscreen,
    mode: modeForAppearance(),
    motion,
    random,
    seed,
    shadow,
    style: holonomyStyle
  })
  syncPageState()
  syncUrl()
}

const announce = (message: string): void => {
  statusMessage.textContent = message
  window.setTimeout(() => {
    if (statusMessage.textContent === message) statusMessage.textContent = ''
  }, 1800)
}

productToggle.addEventListener('click', () => {
  const toggle = () => {
    product = product === 'oneworks' ? 'holonomy' : 'oneworks'
    updatePreview()
    announce(product === 'holonomy' ? '已切换到 Holonomy 图标' : '已切换到 One Works 图标')
  }
  if (document.startViewTransition != null && !prefersReducedMotion.matches) {
    document.startViewTransition(toggle)
  } else {
    toggle()
  }
})

for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const nextTheme = normalizeIconTheme(button.dataset.themeOption)
    if (nextTheme === theme) return
    theme = nextTheme
    updatePreview()
  })
}

for (const button of holonomyStyleButtons) {
  button.addEventListener('click', () => {
    const nextStyle = normalizeHolonomyPreviewStyle(button.dataset.holonomyStyleOption)
    if (nextStyle === holonomyStyle) return
    holonomyStyle = nextStyle
    updatePreview()
  })
}

for (const button of appearanceButtons) {
  button.addEventListener('click', () => {
    if (!appearanceExpanded) {
      appearanceExpanded = true
      syncAppearanceSwitcher()
      return
    }

    const nextAppearance = normalizeIconAppearance(button.dataset.appearanceOption)
    if (nextAppearance !== appearance) {
      appearance = nextAppearance
      updatePreview()
    }
    appearanceExpanded = false
    syncAppearanceSwitcher()
  })
}

appearanceSwitcher.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  appearanceExpanded = false
  syncAppearanceSwitcher()
  appearanceButtons.find(button => button.dataset.appearanceOption === appearance)?.focus()
})

document.addEventListener('click', (event) => {
  if (!appearanceExpanded || appearanceSwitcher.contains(event.target as Node)) return
  appearanceExpanded = false
  syncAppearanceSwitcher()
})

backgroundToggle.addEventListener('change', () => {
  background = backgroundToggle.checked
  updatePreview()
})

motionToggle.addEventListener('change', () => {
  motion = motionToggle.checked
  updatePreview()
})

randomToggle.addEventListener('change', () => {
  random = randomToggle.checked
  updatePreview()
})

shadowToggle.addEventListener('change', () => {
  shadow = shadowToggle.checked
  updatePreview()
})

fullscreenButton.addEventListener('click', () => {
  const toggle = () => {
    fullscreen = !fullscreen
    updatePreview()
  }
  if (document.startViewTransition != null && !prefersReducedMotion.matches) {
    document.startViewTransition(toggle)
  } else {
    toggle()
  }
})

currentDownloadButton.addEventListener('click', () => {
  const currentHandle = product === 'holonomy' ? holonomyHandle : handle
  currentHandle.redraw()
  currentHandle.canvas.toBlob((blob) => {
    if (blob == null) {
      announce('当前图标导出失败')
      return
    }
    const nameParts = product === 'holonomy'
      ? [
        'holonomy',
        holonomyStyle,
        ...(holonomyStyle === 'flat' ? [holonomyFlatAccent] : []),
        modeForAppearance(),
        background ? 'background' : 'transparent',
        motion ? 'frame' : 'static'
      ]
      : [
        'oneworks',
        theme,
        modeForAppearance(),
        background ? 'background' : 'transparent',
        motion ? 'frame' : 'static'
      ]
    downloadBlob(
      blob,
      fileSafeName(nameParts) + '.png'
    )
    announce('已下载当前图标')
  }, 'image/png')
})

completeDownloadButton.addEventListener('click', () => {
  void downloadCompletePackage()
})

prefersDark.addEventListener('change', () => {
  if (appearance === 'system') updatePreview()
})

const setPackageProgress = (label: string): void => {
  completeDownloadButton.disabled = true
  completeDownloadButton.classList.add('isPreparing')
  completeDownloadButton.setAttribute('aria-busy', 'true')
  downloadProgress.dataset.progress = label
}

const clearPackageProgress = (): void => {
  completeDownloadButton.disabled = false
  completeDownloadButton.classList.remove('isPreparing')
  completeDownloadButton.removeAttribute('aria-busy')
  downloadProgress.dataset.progress = ''
}

async function downloadCompletePackage(): Promise<void> {
  if (packageDownloadInProgress) return
  packageDownloadInProgress = true
  const files: ZipFile[] = []
  const total = ONEWORKS_ICON_THEMES.length * PACKAGE_MODES.length * PACKAGE_BACKGROUNDS.length
  let completed = 0
  setPackageProgress(`0/${total}`)

  try {
    for (const packageTheme of ONEWORKS_ICON_THEMES) {
      for (const mode of PACKAGE_MODES) {
        for (const packageBackground of PACKAGE_BACKGROUNDS) {
          const svg = createMobiusSvg({
            backgroundStyle: packageBackground.value,
            mode,
            motion: false,
            seed: handle.seed,
            shadow,
            size: PACKAGE_SIZE,
            theme: packageTheme,
            title: `One Works ${packageTheme} ${mode} icon`
          })
          files.push({
            data: new TextEncoder().encode(svg),
            name: `svg/${fileSafeName([
              'oneworks',
              packageTheme,
              mode,
              packageBackground.label,
              PACKAGE_SIZE
            ])}.svg`
          })
          completed += 1
          setPackageProgress(`${completed}/${total}`)
          await nextPaint()
        }
      }
    }

    const manifest = {
      backgrounds: PACKAGE_BACKGROUNDS.map(option => option.label),
      files: files.map(file => file.name),
      generatedAt: new Date().toISOString(),
      modes: PACKAGE_MODES,
      product: 'oneworks',
      seed: handle.seed,
      size: PACKAGE_SIZE,
      themes: ONEWORKS_ICON_THEMES
    }
    files.push({
      data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)),
      name: 'manifest.json'
    })

    setPackageProgress('ZIP')
    await nextPaint()
    downloadBlob(createStoredZip(files), `oneworks-icons-${fileSafeName([handle.seed])}.zip`)
    announce('已下载全部图标包')
  } catch (error) {
    console.error(error)
    announce('全部图标包导出失败')
  } finally {
    packageDownloadInProgress = false
    clearPackageProgress()
  }
}

function nextPaint(): Promise<void> {
  return new Promise(resolve => window.requestAnimationFrame(() => resolve()))
}

function fileSafeName(parts: readonly (number | string)[]): string {
  return parts
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const zipCrcTable = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < table.length; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[index] = value >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (zipCrcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function dosTimestamp(date = new Date()): { date: number; time: number } {
  return {
    date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
  }
}

function createZipHeader(size: number, fileNameBytes: Uint8Array): Uint8Array {
  return new Uint8Array(size + fileNameBytes.length)
}

function createLocalHeader(file: ZipFile, offset: number): { chunks: Uint8Array[]; nextOffset: number } {
  const encoder = new TextEncoder()
  const fileNameBytes = encoder.encode(file.name)
  const checksum = crc32(file.data)
  const stamp = dosTimestamp()
  const header = createZipHeader(30, fileNameBytes)
  const view = new DataView(header.buffer)
  view.setUint32(0, 0x04034b50, true)
  view.setUint16(4, 20, true)
  view.setUint16(10, stamp.time, true)
  view.setUint16(12, stamp.date, true)
  view.setUint32(14, checksum, true)
  view.setUint32(18, file.data.byteLength, true)
  view.setUint32(22, file.data.byteLength, true)
  view.setUint16(26, fileNameBytes.length, true)
  header.set(fileNameBytes, 30)
  return {
    chunks: [header, file.data],
    nextOffset: offset + header.byteLength + file.data.byteLength
  }
}

function createCentralHeader(file: ZipFile, offset: number): Uint8Array {
  const fileNameBytes = new TextEncoder().encode(file.name)
  const stamp = dosTimestamp()
  const header = createZipHeader(46, fileNameBytes)
  const view = new DataView(header.buffer)
  view.setUint32(0, 0x02014b50, true)
  view.setUint16(4, 20, true)
  view.setUint16(6, 20, true)
  view.setUint16(12, stamp.time, true)
  view.setUint16(14, stamp.date, true)
  view.setUint32(16, crc32(file.data), true)
  view.setUint32(20, file.data.byteLength, true)
  view.setUint32(24, file.data.byteLength, true)
  view.setUint16(28, fileNameBytes.length, true)
  view.setUint32(42, offset, true)
  header.set(fileNameBytes, 46)
  return header
}

function createStoredZip(files: readonly ZipFile[]): Blob {
  const chunks: Uint8Array[] = []
  const centralChunks: Uint8Array[] = []
  let offset = 0

  for (const file of files) {
    const local = createLocalHeader(file, offset)
    chunks.push(...local.chunks)
    centralChunks.push(createCentralHeader(file, offset))
    offset = local.nextOffset
  }

  const centralSize = centralChunks.reduce((sum, chunk) => sum + chunk.byteLength, 0)
  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  endView.setUint32(0, 0x06054b50, true)
  endView.setUint16(8, files.length, true)
  endView.setUint16(10, files.length, true)
  endView.setUint32(12, centralSize, true)
  endView.setUint32(16, offset, true)

  const blobParts = [...chunks, ...centralChunks, end].map((chunk) => {
    const copy = new Uint8Array(chunk.byteLength)
    copy.set(chunk)
    return copy.buffer
  })
  return new Blob(blobParts, { type: 'application/zip' })
}

syncPageState()
syncUrl()
