import { invoke, isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import studioPage from '../prototype/novelspan-home.html?raw'
import '../prototype/studio.css'
import { importLegacyProjects } from './workspace-migration'
import { createApp } from 'vue'
import EventCanvas from './EventCanvas.vue'
import '../prototype/story-system.js'
import '../prototype/studio-locale.js'

const images = import.meta.glob(
  ['../prototype/assets/sky-blue/*.png', '!../prototype/assets/sky-blue/lorecurrent-logo.png',
    '!../prototype/assets/sky-blue/lorecurrent-mark.png', '!../prototype/assets/sky-blue/lorecurrent-app-icon.png'],
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>

const image = (file: string) => images[`../prototype/assets/sky-blue/${file}`] || `./assets/sky-blue/${file}`
const template = new DOMParser().parseFromString(studioPage, 'text/html')
document.head.append(document.importNode(template.querySelector('style')!, true))
const favicon = document.importNode(template.querySelector<HTMLLinkElement>('link[rel=icon]')!, true)
favicon.href = image('lorecurrent-mark-icon.png')
document.head.append(favicon)
const body = document.importNode(template.body, true)
body.querySelector<HTMLImageElement>('.brand-mark')!.src = favicon.href
document.body.append(...body.children)

let flush: () => Promise<unknown> = async () => {}
const native = isTauri() ? { invoke, importLegacyProjects, onSave: (save: typeof flush) => { flush = save } } : null
function mountCanvas(element: Element, props: InstanceType<typeof EventCanvas>['$props']) {
  const app = createApp(EventCanvas, { ...props })
  app.mount(element)
  return () => app.unmount()
}
Object.assign(globalThis, { loreCurrentAssets: image, loreCurrentNative: native, loreCurrentCanvas: mountCanvas })

if (native) {
  const window = getCurrentWindow()
  const bar = document.querySelector<HTMLElement>('.window-bar')!
  const glyphs = bar.querySelector<HTMLElement>('.window-glyphs')!
  bar.querySelector<HTMLElement>('[data-action="model-settings"]')!.hidden = false
  glyphs.removeAttribute('aria-hidden')
  glyphs.classList.add('native-window-controls')
  const windowActions = [
    { label: '最小化', run: () => window.minimize() },
    { label: '最大化或还原', run: () => window.toggleMaximize() },
    { label: '关闭', run: () => window.close() },
  ]
  let closing = false
  const failures = () => {
    closing = false
    globalThis.alert(document.documentElement.lang === 'en'
      ? 'The workspace could not be saved. Keep the window open and try again.'
      : '无法保存工作台。请保留窗口，稍后重试。')
  }
  for (const [index, glyph] of [...glyphs.children].entries()) {
    const { label, run } = windowActions[index]
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('aria-label', label)
    button.title = label
    button.append(...glyph.childNodes)
    button.addEventListener('click', () => { void run().catch(() => {}) })
    glyph.replaceWith(button)
  }
  bar.addEventListener('mousedown', (event) => {
    if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest('.top-tools')) return
    void window.startDragging().catch(() => {})
  })
  void window.onCloseRequested((event) => {
    event.preventDefault()
    if (closing) return
    closing = true
    void flush().then((result) => {
      if (result === false) {
        closing = false
        return
      }
      return window.destroy()
    }).catch(failures)
  })
}

void import('../prototype/studio.js')
