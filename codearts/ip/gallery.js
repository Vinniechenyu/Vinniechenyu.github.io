const angles = [
  ['left','朝左'], ['angle','斜侧'], ['front','正面'], ['right','朝右']
]
const poses = [
  ['hello','打招呼'], ['coding','写代码'], ['hurry','赶进度'], ['sleep','休息'],
  ['idea','有灵感了'], ['document','交付文档'], ['question','有个问题'], ['peek','探头']
]
const extraPoses = [
  ['stand','待命'], ['work','专注工作'], ['drowsy','打瞌睡'], ['dance','庆祝'],
  ['think','思考'], ['run','出发'], ['alert','发现异常'], ['look','悄悄看']
]
const posters = [
  ['web','创意网页'], ['project','项目协作'], ['workspace','工作台搭建'],
  ['presentation','演示文稿'], ['data','数据分析'], ['purple-buddy','Purple Buddy'],
  ['lavender','Lavender Pony'], ['black-buddy','Black Buddy']
]
const merch = [
  ['figure','桌面摆件'], ['backpack','背包挂件'], ['stickers','电脑贴纸'],
  ['tote','帆布袋'], ['bottle','随行杯'], ['mousepad','鼠标垫'],
  ['hoodie','毛绒玩偶'], ['devices','数码配件贴纸'], ['keychain','钥匙扣']
]

const find = selector => document.querySelector(selector)
const imageURL = name => 'images/' + name + '.webp'
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const dialog = find('dialog')
const preview = find('dialog img')
let series, current
function step(index) {
  current = (index + series.length) % series.length
  const [file, caption] = series[current]
  preview.src = imageURL(file)
  preview.alt = caption
  find('#caption').textContent = caption + '　' + (current + 1) + ' / ' + series.length
}
function enlarge(items, index) {
  series = items
  step(index)
  dialog.showModal()
}
function arrows(parent, move) {
  parent.append(find('#arrows').content.cloneNode(true))
  const buttons = parent.querySelectorAll('.arrows button')
  buttons[0].onclick = () => move(-1)
  buttons[1].onclick = () => move(1)
  return buttons
}
arrows(dialog, delta => step(current + delta))
find('.close').onclick = () => dialog.close()
dialog.onclick = e => { if (e.target === dialog) dialog.close() }
dialog.onkeydown = e => {
  if (e.key === 'ArrowLeft') step(current - 1)
  if (e.key === 'ArrowRight') step(current + 1)
}
let touch
dialog.ontouchstart = e => { touch = e.touches.length === 1 ? e.touches[0].clientX : null }
dialog.ontouchend = e => {
  if (touch == null || e.touches.length) return
  const dx = touch - e.changedTouches[0].clientX
  if (Math.abs(dx) > 60) step(current + Math.sign(dx))
}

function gallery(parent, items, prefix = '') {
  const labelled = items.map(([file, name]) => [file, prefix + name])
  parent.replaceChildren(...items.map(([file, name], i) => {
    const tile = document.createElement('button')
    tile.className = 'tile'
    tile.setAttribute('aria-label', '放大查看' + labelled[i][1])
    const img = new Image()
    img.alt = labelled[i][1]
    img.loading = 'lazy'
    img.src = imageURL(file)
    tile.append(img)
    if (parent.classList.contains('grid')) {
      const label = document.createElement('span')
      label.textContent = name
      tile.append(label)
    }
    tile.onclick = () => enlarge(labelled, i)
    return tile
  }))
}
gallery(find('#angles'), angles, '白色独角兽 · ')

const choices = find('.stage .choices')
const poseChoices = find('#poses .choices')
poseChoices.append(...Array.from(choices.children, button => button.cloneNode(true)))
const variants = Array.from(choices.children, button => [button.dataset.tone, button.textContent + '独角兽'])
const more = find('.more')
let tone = 'white'
function showPoses() {
  const extended = more.getAttribute('aria-expanded') === 'true'
  const list = extended ? poses.concat(extraPoses) : poses
  const name = variants.find(([key]) => key === tone)[1]
  gallery(find('#actions'), list.map(([file, label]) => [tone + '-' + file, label]), name + ' · ')
  more.hidden = tone !== 'white'
  more.textContent = extended ? '收起' : '查看其余 8 个动作'
}
for (const group of [choices, poseChoices]) {
  for (const button of group.children) {
    button.onclick = () => {
      tone = button.dataset.tone
      for (const option of document.querySelectorAll('[data-tone]')) {
        option.setAttribute('aria-pressed', option.dataset.tone === tone)
      }
      const name = button.textContent + '独角兽'
      find('.portrait img').src = imageURL(tone)
      find('.portrait img').alt = name + '，紫色独角和鬃毛，眼睛形似左尖括号'
      find('.portrait').setAttribute('aria-label', '放大查看' + name)
      more.setAttribute('aria-expanded', 'false')
      showPoses()
    }
  }
}
find('.portrait').onclick = () => enlarge(variants, variants.findIndex(([key]) => key === tone))
more.onclick = () => {
  const collapse = more.getAttribute('aria-expanded') === 'true'
  more.setAttribute('aria-expanded', !collapse)
  showPoses()
  if (collapse) more.scrollIntoView({block:'nearest'})
}
showPoses()

function reel(id, items) {
  const strip = find(id + ' .strip')
  gallery(strip, items)
  const [prev, next] = arrows(find(id + ' .info'), delta => {
    const distance = strip.children[1].offsetLeft - strip.children[0].offsetLeft
    strip.scrollBy({left:delta * distance, behavior:reducedMotion.matches ? 'instant' : 'smooth'})
  })
  function update() {
    prev.disabled = strip.scrollLeft < 2
    next.disabled = strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 2
  }
  strip.addEventListener('scroll', update, {passive:true})
  new ResizeObserver(update).observe(strip)
  update()
}
reel('#posters', posters)
reel('#merch', merch)

const links = [...document.querySelectorAll('nav a')]
function markSection() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
  const active = atEnd ? links.at(-1) : links.filter(a => find(a.hash).getBoundingClientRect().top < innerHeight * .35).at(-1)
  for (const a of links) {
    if (a === active) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  }
}
addEventListener('scroll', markSection, {passive:true})
markSection()
