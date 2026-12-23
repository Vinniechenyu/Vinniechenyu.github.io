// Decorative, responsive drawings. Neither canvas participates in page layout.
(() => {
  const root = document.documentElement
  const banner = document.querySelector('#blueprint')
  const footer = document.querySelector('#letters')

  function paint(canvas, draw) {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.scale(dpr, dpr)
    ctx.strokeStyle = ctx.fillStyle = getComputedStyle(root).getPropertyValue('--ink')
    draw(ctx, w, h)
  }

  function blueprint(ctx, w, h) {
    const light = root.dataset.theme === 'light'
    const width = Math.min(1200, w)
    const scale = Math.min(1, Math.max(.52, width / 1200))
    ctx.translate(w / 2, 0)
    ctx.scale(scale, scale)
    const half = width / (2 * scale), height = h / scale

    function line(x, y, x2, y2) {
      ctx.moveTo(x, y)
      ctx.lineTo(x2, y2)
    }
    function panel(x, y, content) {
      ctx.save()
      ctx.translate(x, y)
      ctx.transform(1, -.5, 1, .5, 0, 0)
      ctx.beginPath()
      ctx.roundRect(-96, -66, 192, 132, 7)
      content()
      ctx.stroke()
      ctx.restore()
    }

    // Use the same projected plane for the grid, window outlines and controls.
    ctx.globalAlpha = light ? .075 : .047
    ctx.beginPath()
    for (let x = -half - height * 2; x <= half + height * 2; x += 178) {
      line(x, 0, x - 2 * height, height)
      line(-x, 0, -x + 2 * height, height)
    }
    ctx.stroke()
    ctx.globalAlpha = light ? .23 : .13
    if (light) ctx.lineWidth = 1.15
    const side = half - 166
    panel(-side, height * .45, () => {
      ctx.roundRect(-78, -48, 92, 8, 4)
      ctx.roundRect(50, -54, 22, 22, 11)
      ctx.roundRect(-78, -15, 156, 62, 4)
      line(-76, -13, 76, 45)
      line(-76, 45, 76, -13)
    })
    panel(side, height * .42, () => {
      line(-76, 46, 76, 46)
      const bars = [37, 61, 48, 88]
      bars.forEach((bar, i) => ctx.roundRect(-72 + i * 39, 36 - bar, 23, bar, 3))
    })
    panel(side + 35, height * .94, () => {
      for (let y = -45; y <= 42; y += 28) {
        ctx.roundRect(-75, y, 115, 7, 3)
        ctx.roundRect(57, y - 3, 13, 13, 2)
      }
    })
    panel(64 - side, height, () => {
      ctx.roundRect(-80, -46, 100, 24, 6)
      ctx.roundRect(-45, -9, 125, 24, 6)
    })

    ctx.globalCompositeOperation = 'destination-in'
    ctx.globalAlpha = w < 700 ? .65 : 1
    const horizontal = ctx.createLinearGradient(-half, 0, half, 0)
    for (const [stop, opacity] of [[0,0],[.13,1],[.32,.15],[.5,0],[.68,.15],[.87,1],[1,0]]) {
      horizontal.addColorStop(stop, 'rgba(0,0,0,' + opacity + ')')
    }
    ctx.fillStyle = horizontal
    ctx.fillRect(-half, 0, 2 * half, height)
    const vertical = ctx.createLinearGradient(0, 0, 0, height)
    vertical.addColorStop(0, 'rgba(0,0,0,.6)')
    vertical.addColorStop(.35, '#000')
    vertical.addColorStop(1, 'transparent')
    ctx.fillStyle = vertical
    ctx.fillRect(-half, 0, 2 * half, height)
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // The grid extends below the hero so the last rows can fade past the tabs.
  const hero = banner.parentElement
  const texture = document.querySelector('#hero-dots')
  const points = []
  let cursor = null, waves = [], trailFrame = 0, lastTime = 0

  function resetTexture(ctx, w, h) {
    cancelAnimationFrame(trailFrame)
    trailFrame = lastTime = 0
    cursor = null
    waves = []
    points.length = 0
    if (reduced.matches) return
    for (let y = 10; y < h; y += 20) {
      for (let x = w / 2 % 20; x < w; x += 20) {
        points.push({x, y, dx:0, dy:0, glow:0})
      }
    }
  }

  function drawTexture(now) {
    const ctx = texture.getContext('2d')
    const dt = lastTime ? Math.min(64, now - lastTime) : 16
    const follow = 1 - Math.exp(-dt / 65)
    const decay = Math.exp(-dt / 145)
    const strength = cursor ? .32 + .68 * Math.exp(-Math.max(0, now - cursor.time) / 390) : 0
    let moving = cursor && strength > .325
    lastTime = now
    waves = waves.filter(w => now - w.time < 540)
    ctx.clearRect(0, 0, texture.clientWidth, texture.clientHeight)
    for (const dot of points) {
      const dx = cursor ? cursor.x - dot.x : 0, dy = cursor ? cursor.y - dot.y : 0
      const distance = dx * dx + dy * dy
      const influence = cursor && distance < 32000 ? Math.exp(-distance / 5700) : 0
      dot.dx += (dx * influence * .32 - dot.dx) * follow
      dot.dy += (dy * influence * .32 - dot.dy) * follow
      const target = influence * strength
      dot.glow = Math.max(target, dot.glow * decay)
      if (dot.glow > target + .005) moving = true

      // Each click sends a short outward pulse through the same grid.
      let pulse = 0
      for (const wave of waves) {
        const t = Math.max(0, (now - wave.time) / 540)
        const d = Math.hypot(wave.x - dot.x, wave.y - dot.y) - 122 * t * (2 - t)
        pulse = Math.max(pulse, Math.exp(-d * d / 520) * (1 - t))
      }
      const level = Math.min(1, dot.glow + pulse)
      if (level < .01) continue
      ctx.globalAlpha = level * .43
      ctx.beginPath()
      ctx.arc(dot.x + dot.dx, dot.y + dot.dy, .75 + .35 * level + pulse * .7, 0, Math.PI * 2)
      ctx.fill()
    }
    trailFrame = moving || waves.length ? requestAnimationFrame(drawTexture) : 0
    if (!trailFrame) lastTime = 0
  }

  function trackHero(event) {
    const click = event.type === 'click'
    if (reduced.matches || (!click && event.pointerType === 'touch')) return
    if (click && (!event.detail || !window.getSelection()?.isCollapsed)) return
    const rect = texture.getBoundingClientRect()
    const point = {x:event.clientX - rect.left, y:event.clientY - rect.top, time:performance.now()}
    if (click) waves.push(point)
    else cursor = point
    if (!trailFrame) trailFrame = requestAnimationFrame(drawTexture)
  }
  function leaveHero() {
    if (!cursor) return
    cursor = null
    if (!trailFrame) trailFrame = requestAnimationFrame(drawTexture)
  }
  hero.addEventListener('pointerenter', trackHero)
  hero.addEventListener('pointermove', trackHero)
  hero.addEventListener('click', trackHero)
  hero.addEventListener('pointerleave', leaveHero)
  hero.addEventListener('pointercancel', leaveHero)
  window.addEventListener('blur', leaveHero)
  reduced.addEventListener('change', () => paint(texture, resetTexture))

  const glyphs = '.:-=+*#%@'
  const dots = []
  let pointer = null, radius = 0, frame = 0
  // Sample the glyphs once per size, then reuse those dots for the hover trail.
  function letters(ctx, w, h) {
    cancelAnimationFrame(frame)
    pointer = null
    dots.length = 0
    if (!w || !h) return
    ctx.fillStyle = getComputedStyle(footer).getPropertyValue('--dots')
    const step = Math.max(3.6, w / 158)
    const mask = document.createElement('canvas')
    mask.width = Math.round(w * .92 / step)
    mask.height = Math.round(h * .82 / step)
    const ink = mask.getContext('2d')
    ink.font = '900 120px Arial, sans-serif'
    const label = 'VINNIE'
    const m = ink.measureText(label)
    ink.scale(mask.width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
      mask.height / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
    ink.fillText(label, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent)
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data
    const left = (w - (mask.width - 1) * step) / 2
    const top = (h - (mask.height - 1) * step) / 2
    for (let y = 0; y < mask.height; y++) {
      for (let x = 0; x < mask.width; x++) {
        const coverage = pixels[(y * mask.width + x) * 4 + 3] / 255
        if (coverage < .08) continue
        const fade = y / mask.height
        const r = step * .41 * Math.sqrt(coverage) * (1 - .19 * fade)
        dots.push({x:left + x * step, y:top + y * step, r, opacity:.70 - .22 * fade, heat:0})
      }
    }
    radius = Math.max(22, step * 4)
    ctx.font = Math.round(step * 1.34) + 'px ui-monospace, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    drawDots(performance.now())
  }

  // Heat the entire pointer path so fast sweeps still leave a continuous trail.
  function trace(event) {
    if (event.pointerType === 'touch') return
    const next = {x:event.offsetX, y:event.offsetY}
    const from = pointer || next
    pointer = next
    const dx = next.x - from.x, dy = next.y - from.y
    const lengthSq = dx * dx + dy * dy
    const now = performance.now()
    for (const dot of dots) {
      const t = lengthSq ? Math.min(1, Math.max(0, ((dot.x - from.x) * dx + (dot.y - from.y) * dy) / lengthSq)) : 0
      const dist = Math.hypot(dot.x - from.x - t * dx, dot.y - from.y - t * dy)
      if (dist < radius) {
        dot.heat = Math.max(dot.heat, 1 - dist / radius)
        dot.time = now
      }
    }
    if (!frame) frame = requestAnimationFrame(drawDots)
  }

  function drawDots(now) {
    const ctx = footer.getContext('2d')
    ctx.clearRect(0, 0, footer.clientWidth, footer.clientHeight)
    let fading = false
    for (const dot of dots) {
      const hold = pointer ? Math.max(0, 1 - Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / radius) : 0
      const elapsed = Math.max(0, now - (dot.time || now))
      const trace = reduced.matches ? 0 : dot.heat * Math.exp(-elapsed / 215)
      const level = Math.max(hold, trace)
      ctx.globalAlpha = Math.min(1, dot.opacity * (1 + level * .78))
      if (level > .055) {
        const index = Math.round(level * (glyphs.length - 1))
        ctx.fillText(glyphs[index], dot.x, dot.y)
        if (trace > hold + .005) fading = true
      } else {
        ctx.beginPath()
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2)
        ctx.fill()
      }
      dot.heat = level > .055 ? level : 0
      dot.time = now
    }
    frame = fading ? requestAnimationFrame(drawDots) : 0
  }

  function release() {
    if (!pointer) return
    pointer = null
    for (const dot of dots) dot.time = performance.now()
    if (!frame) frame = requestAnimationFrame(drawDots)
  }
  footer.addEventListener('pointerenter', trace)
  footer.addEventListener('pointermove', trace)
  footer.addEventListener('pointerleave', release)
  footer.addEventListener('pointercancel', release)
  window.addEventListener('blur', release)

  function redraw() {
    paint(banner, blueprint)
    paint(texture, resetTexture)
    paint(footer, letters)
  }
  const resize = new ResizeObserver(redraw)
  resize.observe(banner)
  resize.observe(footer)
  new MutationObserver(redraw).observe(root, {attributes:true, attributeFilter:['data-theme']})
})()
