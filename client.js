/**
 * dsh-plugin-cut-screen — client half.
 *
 * Adds a WeChat-style "scissors" button to the composer tool row
 * (`conversation.input.left`). Clicking it captures the screen, lets the user
 * drag a region, then copies the crop to the clipboard AND pastes it into the
 * composer as an image attachment.
 *
 * Plain DOM is used for the selection overlay so it can live above every app
 * dialog without fighting React portals or the app's modal layer.
 */

window.__ModuleLoader__.load({
  id: 'dsh-plugin-cut-screen',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'cutScreen'

    const en = {
      action: 'Screenshot',
      selectHint: 'Drag to select an area · Enter to confirm · Esc to cancel',
      confirm: 'Confirm',
      cancelSelect: 'Cancel',
      copied: 'Screenshot copied and attached to the composer',
      clipboardOnly: 'Screenshot copied to clipboard; attaching to the composer failed — press Ctrl+V instead',
      failed: 'Screenshot finished, but neither copying nor attaching succeeded',
      unavailableTitle: 'This window cannot be captured directly',
      unavailableBody: 'The desktop app does not grant screen-capture permission. Press Win+Shift+S to take a screenshot, then choose “Read clipboard”; or pick an image file and crop it here.',
      readClipboard: 'Read clipboard',
      pickFile: 'Choose image file',
      cancel: 'Cancel',
      noClipboardImage: 'There is no image in the clipboard',
      clipboardDenied: 'Could not read the clipboard — please allow clipboard access',
      captureFailed: 'Screen capture failed: ',
      captureCancelled: 'Screen capture cancelled',
    }

    const zh = {
      action: '截图',
      selectHint: '拖拽框选区域 · Enter 确认 · Esc 取消',
      confirm: '确定',
      cancelSelect: '取消',
      copied: '截图已复制，并插入输入框',
      clipboardOnly: '截图已复制到剪贴板；插入输入框失败，可直接 Ctrl+V',
      failed: '截图完成，但复制和插入输入框都失败了',
      unavailableTitle: '当前窗口无法直接截屏',
      unavailableBody: '桌面端未开放屏幕捕获权限。可先按 Win+Shift+S 截图，再点「读取剪贴板」；也可以直接选择图片文件，在这里框选。',
      readClipboard: '读取剪贴板',
      pickFile: '选择图片文件',
      cancel: '取消',
      noClipboardImage: '剪贴板里没有图片',
      clipboardDenied: '读取剪贴板失败，请允许剪贴板权限',
      captureFailed: '截屏失败：',
      captureCancelled: '已取消截屏',
    }

    const CSS = `
.cut-screen-btn{display:grid;place-items:center;flex:none;width:28px;height:28px;padding:0;margin:0;border:none;border-radius:999px;background:var(--dsw-specific-selector,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit);cursor:pointer;transition:background .12s ease,opacity .12s ease}
.cut-screen-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid,rgba(127,127,127,.22))}
.cut-screen-btn:disabled{opacity:.5;cursor:default}
.cut-screen-btn svg{display:block}

.cut-screen-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483001;max-width:min(520px,calc(100vw - 32px));padding:8px 14px;border-radius:10px;background:rgba(22,22,24,.9);color:#fff;font-size:13px;line-height:18px;font-family:inherit;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.3);pointer-events:none;animation:cut-screen-fade .16s ease}
@keyframes cut-screen-fade{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%,0)}}

.cut-screen-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.5);cursor:crosshair;user-select:none;-webkit-user-select:none;outline:none;font-family:inherit}
.cut-screen-shot{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none}
.cut-screen-sel{position:absolute;box-sizing:border-box;border:1px solid #4e83fd;box-shadow:0 0 0 9999px rgba(0,0,0,.5);pointer-events:none;z-index:1}
.cut-screen-sel[hidden]{display:none}
.cut-screen-dot{position:absolute;width:6px;height:6px;background:#fff;border:1px solid #4e83fd;border-radius:1px;pointer-events:none}
.cut-screen-tip{position:absolute;left:50%;top:16px;transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:rgba(22,22,24,.78);color:#fff;font-size:12px;line-height:18px;white-space:nowrap;pointer-events:none;z-index:3}
.cut-screen-bar{position:absolute;display:flex;gap:6px;padding:6px;border-radius:10px;background:rgba(28,28,30,.94);box-shadow:0 8px 26px rgba(0,0,0,.42);z-index:4}
.cut-screen-bar[hidden]{display:none}
.cut-screen-bar button{display:grid;place-items:center;width:30px;height:30px;padding:0;margin:0;border:none;border-radius:8px;background:transparent;color:#fff;cursor:pointer;transition:background .12s ease}
.cut-screen-bar button:hover{background:rgba(255,255,255,.14)}
.cut-screen-bar button.cut-screen-ok{background:#4e83fd;color:#fff}
.cut-screen-bar button.cut-screen-ok:hover{background:#3f74ee}

.cut-screen-mask{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;background:rgba(0,0,0,.38);font-family:inherit}
.cut-screen-card{width:min(420px,100%);box-sizing:border-box;padding:18px 18px 14px;border-radius:14px;background:Canvas;color:CanvasText;border:1px solid rgba(127,127,127,.24);box-shadow:0 20px 56px rgba(0,0,0,.32)}
.cut-screen-card h3{margin:0 0 8px;font-size:15px;line-height:22px;font-weight:600}
.cut-screen-card p{margin:0 0 16px;font-size:13px;line-height:20px;color:rgba(127,127,127,.95)}
.cut-screen-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.cut-screen-actions button{height:30px;padding:0 14px;border-radius:8px;border:1px solid rgba(127,127,127,.28);background:transparent;color:CanvasText;font-family:inherit;font-size:13px;cursor:pointer;transition:background .12s ease}
.cut-screen-actions button:hover{background:rgba(127,127,127,.14)}
.cut-screen-actions button.cut-screen-primary{border-color:transparent;background:#4e83fd;color:#fff}
.cut-screen-actions button.cut-screen-primary:hover{background:#3f74ee}
`

    // ------------------------------------------------------------------ utils

    function makeT(props) {
      const scoped = props !== null && typeof props === 'object' ? props.t : undefined
      const fallback = (key) => zh[key] ?? en[key] ?? key
      if (typeof scoped !== 'function') return fallback
      return (key, params) => {
        try {
          const value = scoped(key, params)
          return typeof value === 'string' && value !== '' ? value : fallback(key)
        } catch {
          return fallback(key)
        }
      }
    }

    function ScissorsIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 15,
        height: 15,
        fill: 'none',
        'stroke-width': 1.25,
        'aria-hidden': 'true',
      },
      h('circle', { cx: 4, cy: 12.1, r: 2.15, stroke: 'currentColor' }),
      h('circle', { cx: 4, cy: 3.9, r: 2.15, stroke: 'currentColor' }),
      h('path', { d: 'M5.75 5.35 14 12.4', stroke: 'currentColor', 'stroke-linecap': 'round' }),
      h('path', { d: 'M5.75 10.65 14 3.6', stroke: 'currentColor', 'stroke-linecap': 'round' }))
    }

    const CHECK = [h('path', { d: 'M3.6 8.4 6.6 11.4 12.4 5' })]
    const CROSS = [h('path', { d: 'M4.6 4.6 11.4 11.4' }), h('path', { d: 'M11.4 4.6 4.6 11.4' })]

    function svgIcon(children) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 15,
        height: 15,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
      }, children)
    }

    function toast(message) {
      try {
        const node = document.createElement('div')
        node.className = 'cut-screen-toast'
        node.setAttribute('role', 'status')
        node.textContent = message
        document.body.appendChild(node)
        window.setTimeout(() => { node.remove() }, 2800)
      } catch {
        // A missing toast must never break the flow.
      }
    }

    function canvasToBlob(canvas) {
      return new Promise((resolve, reject) => {
        try {
          canvas.toBlob((blob) => {
            if (blob === null) reject(new Error('canvas.toBlob returned null'))
            else resolve(blob)
          }, 'image/png')
        } catch (error) {
          reject(error)
        }
      })
    }

    function sleep(ms) {
      return new Promise((resolve) => window.setTimeout(resolve, ms))
    }

    async function blobToCanvas(blob) {
      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      canvas.getContext('2d').drawImage(bitmap, 0, 0)
      if (typeof bitmap.close === 'function') bitmap.close()
      return canvas
    }

    // -------------------------------------------------------------- capturing

    async function captureScreen() {
      const media = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
      if (media === undefined || media === null || typeof media.getDisplayMedia !== 'function') {
        throw new Error('getDisplayMedia is unavailable')
      }
      const stream = await media.getDisplayMedia({ video: true, audio: false })
      try {
        const track = stream.getVideoTracks()[0]
        const video = document.createElement('video')
        video.muted = true
        video.playsInline = true
        video.srcObject = stream
        await video.play().catch(() => {})
        const settings = track !== undefined && typeof track.getSettings === 'function' ? track.getSettings() : {}
        const deadline = Date.now() + 3000
        while ((video.videoWidth === 0 || video.videoHeight === 0) && Date.now() < deadline) {
          await sleep(40)
        }
        const width = video.videoWidth || settings.width || window.innerWidth
        const height = video.videoHeight || settings.height || window.innerHeight
        if (width === 0 || height === 0) throw new Error('the captured video has no frame')
        await sleep(80)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').drawImage(video, 0, 0, width, height)
        return canvas
      } finally {
        for (const item of stream.getTracks()) {
          try { item.stop() } catch {}
        }
      }
    }

    // ---------------------------------------------------------------- cropping

    /**
     * Opens the full-screen crop overlay for `source` (a canvas holding the
     * original pixels). Resolves once the overlay is closed either way.
     */
    async function openCrop(source, t) {
      const blob = await canvasToBlob(source)
      const url = URL.createObjectURL(blob)

      const img = document.createElement('img')
      img.className = 'cut-screen-shot'
      img.src = url
      img.draggable = false
      img.alt = ''

      const sel = document.createElement('div')
      sel.className = 'cut-screen-sel'
      sel.hidden = true
      const dots = []
      for (let index = 0; index < 4; index += 1) {
        const dot = document.createElement('div')
        dot.className = 'cut-screen-dot'
        sel.appendChild(dot)
        dots.push(dot)
      }

      const tip = document.createElement('div')
      tip.className = 'cut-screen-tip'
      tip.textContent = t('selectHint')

      const bar = document.createElement('div')
      bar.className = 'cut-screen-bar'
      bar.hidden = true
      const okButton = document.createElement('button')
      okButton.type = 'button'
      okButton.className = 'cut-screen-ok'
      okButton.title = t('confirm')
      okButton.setAttribute('aria-label', t('confirm'))
      okButton.appendChild(svgIcon(CHECK))
      const cancelButton = document.createElement('button')
      cancelButton.type = 'button'
      cancelButton.title = t('cancelSelect')
      cancelButton.setAttribute('aria-label', t('cancelSelect'))
      cancelButton.appendChild(svgIcon(CROSS))
      bar.append(okButton, cancelButton)

      const root = document.createElement('div')
      root.className = 'cut-screen-overlay'
      root.tabIndex = -1
      root.append(img, sel, tip, bar)
      document.body.appendChild(root)

      /** Geometry of the painted (letterboxed) image inside the viewport. */
      function contentRect() {
        const box = root.getBoundingClientRect()
        const scale = Math.min(box.width / source.width, box.height / source.height)
        const width = source.width * scale
        const height = source.height * scale
        return {
          left: box.left + (box.width - width) / 2,
          top: box.top + (box.height - height) / 2,
          width,
          height,
          scale,
        }
      }

      function clampTo(clientX, clientY) {
        const rect = contentRect()
        return {
          x: Math.min(Math.max(clientX, rect.left), rect.left + rect.width),
          y: Math.min(Math.max(clientY, rect.top), rect.top + rect.height),
        }
      }

      let origin = null
      let selection = null

      function paint(box) {
        selection = box
        sel.style.left = `${box.x}px`
        sel.style.top = `${box.y}px`
        sel.style.width = `${box.w}px`
        sel.style.height = `${box.h}px`
        const positions = [
          [box.x, box.y],
          [box.x + box.w, box.y],
          [box.x, box.y + box.h],
          [box.x + box.w, box.y + box.h],
        ]
        for (let index = 0; index < dots.length; index += 1) {
          const [x, y] = positions[index]
          dots[index].style.left = `${x - box.x - 3}px`
          dots[index].style.top = `${y - box.y - 3}px`
        }
      }

      function placeBar(box) {
        const width = bar.offsetWidth || 78
        const height = bar.offsetHeight || 42
        let left = box.x + box.w - width
        let top = box.y + box.h + 10
        if (top + height > window.innerHeight - 8) top = box.y - height - 10
        if (top < 8) top = box.y + 8
        left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
        bar.style.left = `${left}px`
        bar.style.top = `${top}px`
      }

      const teardown = () => {
        try { root.remove() } catch {}
        try { URL.revokeObjectURL(url) } catch {}
        window.removeEventListener('keydown', onKeyDown, true)
        document.removeEventListener('keydown', onKeyDown, true)
      }

      async function confirm() {
        if (selection === null) return
        const rect = contentRect()
        const sx = Math.max(0, Math.round((selection.x - rect.left) / rect.scale))
        const sy = Math.max(0, Math.round((selection.y - rect.top) / rect.scale))
        const sw = Math.max(1, Math.min(source.width - sx, Math.round(selection.w / rect.scale)))
        const sh = Math.max(1, Math.min(source.height - sy, Math.round(selection.h / rect.scale)))
        teardown()

        const out = document.createElement('canvas')
        const shrink = Math.min(1, 4000 / Math.max(sw, sh))
        out.width = Math.max(1, Math.round(sw * shrink))
        out.height = Math.max(1, Math.round(sh * shrink))
        out.getContext('2d').drawImage(source, sx, sy, sw, sh, 0, 0, out.width, out.height)

        let result
        try {
          result = await canvasToBlob(out)
        } catch (error) {
          toast(`${t('captureFailed')}${error instanceof Error ? error.message : String(error)}`)
          return
        }
        const copied = await copyImage(result)
        const attached = attachAsAttachment(result)
        if (attached) toast(t('copied'))
        else if (copied) toast(t('clipboardOnly'))
        else toast(t('failed'))
      }

      root.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return
        if (bar.contains(event.target)) return
        event.preventDefault()
        const point = clampTo(event.clientX, event.clientY)
        origin = point
        bar.hidden = true
        sel.hidden = false
        paint({ x: point.x, y: point.y, w: 0, h: 0 })
        try { root.setPointerCapture(event.pointerId) } catch {}
      })

      root.addEventListener('pointermove', (event) => {
        if (origin === null) return
        const point = clampTo(event.clientX, event.clientY)
        paint({
          x: Math.min(origin.x, point.x),
          y: Math.min(origin.y, point.y),
          w: Math.abs(point.x - origin.x),
          h: Math.abs(point.y - origin.y),
        })
      })

      root.addEventListener('pointerup', (event) => {
        if (origin === null) return
        origin = null
        try { root.releasePointerCapture(event.pointerId) } catch {}
        if (selection === null || selection.w < 4 || selection.h < 4) {
          sel.hidden = true
          selection = null
          return
        }
        bar.hidden = false
        placeBar(selection)
      })
      okButton.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        void confirm()
      })
      cancelButton.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        teardown()
      })

      function onKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          teardown()
          return
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          void confirm()
        }
      }
      window.addEventListener('keydown', onKeyDown, true)

      root.addEventListener('contextmenu', (event) => {
        event.preventDefault()
        if (selection !== null) {
          selection = null
          sel.hidden = true
          bar.hidden = true
          return
        }
        teardown()
      })

      root.focus()
    }

    // ------------------------------------------------------- clipboard / paste

    async function copyImage(blob) {
      try {
        if (typeof ClipboardItem === 'undefined') return false
        const clipboard = navigator.clipboard
        if (clipboard === undefined || clipboard === null || typeof clipboard.write !== 'function') return false
        await clipboard.write([new ClipboardItem({ 'image/png': blob })])
        return true
      } catch {
        return false
      }
    }

    /**
     * Hands the image to the composer by dispatching a synthetic paste event on
     * <body>. The conversation file-intake listens on `document`, ignores events
     * whose origin is editable, and routes the files to the main composer.
     */
    function attachAsAttachment(blob) {
      try {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        const file = new File([blob], `screenshot-${stamp}.png`, { type: 'image/png' })
        const transfer = new DataTransfer()
        transfer.items.add(file)

        const active = document.activeElement
        if (active instanceof HTMLElement && active !== document.body) active.blur()

        let event = null
        try {
          event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer })
        } catch {
          event = null
        }
        if (event === null || event.clipboardData === null) {
          event = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
          Object.defineProperty(event, 'clipboardData', { value: transfer, configurable: true })
        }
        document.body.dispatchEvent(event)
        return event.defaultPrevented
      } catch {
        return false
      }
    }

    async function readClipboardImage() {
      const clipboard = navigator.clipboard
      if (clipboard === undefined || clipboard === null || typeof clipboard.read !== 'function') {
        throw new Error('clipboard.read is unavailable')
      }
      const items = await clipboard.read()
      for (const item of items) {
        const type = item.types.find((value) => value.startsWith('image/'))
        if (type === undefined) continue
        const blob = await item.getType(type)
        return await blobToCanvas(blob)
      }
      throw new Error('empty')
    }

    function pickImageFile() {
      return new Promise((resolve) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'image/*'
        input.style.display = 'none'
        input.addEventListener('change', () => {
          const file = input.files !== null && input.files.length > 0 ? input.files[0] : null
          input.remove()
          resolve(file)
        }, { once: true })
        document.body.appendChild(input)
        input.click()
      })
    }

    /** Fallback card shown when this window cannot capture the screen itself. */
    function openFallback(t) {
      const mask = document.createElement('div')
      mask.className = 'cut-screen-mask'
      const card = document.createElement('div')
      card.className = 'cut-screen-card'
      card.setAttribute('role', 'group')

      const title = document.createElement('h3')
      title.textContent = t('unavailableTitle')
      const body = document.createElement('p')
      body.textContent = t('unavailableBody')

      const actions = document.createElement('div')
      actions.className = 'cut-screen-actions'

      const close = () => {
        try { mask.remove() } catch {}
        window.removeEventListener('keydown', onKeyDown, true)
      }

      const readButton = document.createElement('button')
      readButton.type = 'button'
      readButton.className = 'cut-screen-primary'
      readButton.textContent = t('readClipboard')
      readButton.addEventListener('click', async () => {
        try {
          const canvas = await readClipboardImage()
          close()
          await openCrop(canvas, t)
        } catch (error) {
          toast(error instanceof Error && error.message === 'empty' ? t('noClipboardImage') : t('clipboardDenied'))
        }
      })

      const fileButton = document.createElement('button')
      fileButton.type = 'button'
      fileButton.textContent = t('pickFile')
      fileButton.addEventListener('click', async () => {
        const file = await pickImageFile()
        if (file === null) return
        try {
          const canvas = await blobToCanvas(file)
          close()
          await openCrop(canvas, t)
        } catch (error) {
          toast(`${t('captureFailed')}${error instanceof Error ? error.message : String(error)}`)
        }
      })

      const cancelButton = document.createElement('button')
      cancelButton.type = 'button'
      cancelButton.textContent = t('cancel')
      cancelButton.addEventListener('click', close)

      actions.append(readButton, fileButton, cancelButton)
      card.append(title, body, actions)
      mask.appendChild(card)
      mask.addEventListener('pointerdown', (event) => {
        if (event.target === mask) close()
      })

      function onKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }
      window.addEventListener('keydown', onKeyDown, true)

      document.body.appendChild(mask)
    }

    async function startCapture(t) {
      let canvas = null
      try {
        canvas = await captureScreen()
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (message.includes('Permission denied') || message.includes('NotAllowed')) {
          toast(t('captureCancelled'))
        }
        openFallback(t)
        return
      }
      await openCrop(canvas, t)
    }

    // -------------------------------------------------------------- components

    function CutScreenButton(props) {
      const t = makeT(props)
      return h('button', {
        type: 'button',
        'data-cut-screen': '',
        className: 'cut-screen-btn',
        title: t('action'),
        'aria-label': t('action'),
        onMouseDown: (event) => { event.preventDefault() },
        onClick: (event) => {
          event.preventDefault()
          void startCapture(t)
        },
      }, h(ScissorsIcon, null))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-plugin', 'dsh-plugin-cut-screen')
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        })

        ctx.effect(() => ctx.locale.register(NS, { en, zh }))

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'cut-screen',
          order: 40,
          locale: NS,
        }, CutScreenButton))
      },
    }
  },
})
