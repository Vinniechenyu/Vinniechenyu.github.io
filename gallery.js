const gallery = document.querySelector('#gallery')
const heroNote = document.querySelector('.hero-note')
const coverVersion = new URL(document.currentScript.src).search
const search = document.querySelector('#q')
const searchOpen = document.querySelector('#search-open')
const searchClose = document.querySelector('#search-close')
const searchCount = document.querySelector('#search-count')
const empty = document.querySelector('.empty')
const primary = document.querySelector('.primary')
const filters = document.querySelector('.filters')
const projectFilter = document.querySelector('#project')
const typeFilter = document.querySelector('#type')
let openFilter = null
let activeType = ''
const areas = ['Works', 'Patterns', 'Skills', 'Methodology']
let area = 'Works'
let selected = ''

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function directLink(url, label, className) {
  const link = element('a', className, label)
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener'
  return link
}

function coverMode(work) {
  if (work.mode) return work.mode
  if (work.type === '交互原型' || work.type === '可视化工具') return '可交互'
  if (work.type === 'Skills') return '可复用'
  return '可阅读'
}

function project(work, mode) {
  const card = element('article', 'card')
  card.dataset.project = work.project
  const link = directLink(work.href, '', 'direct')
  link.setAttribute('aria-label', work.title + ' · ' + mode)
  const shot = element('div', 'shot')
  const img = element('img', 'screen')
  img.loading = 'lazy'
  img.decoding = 'async'
  img.src = 'assets/screens/' + work.cover + coverVersion
  img.alt = ''
  shot.append(img, element('span', 'cover-mode', mode))
  link.append(shot)
  const body = element('div', 'body')
  const title = element('h3', '', work.title)
  if (work.highlight) {
    const heading = element('div', 'tagged-title')
    heading.append(title, element('span', 'highlight-tag', work.highlight))
    body.append(heading)
  } else {
    body.append(title)
  }
  if (work.desc) body.append(element('p', 'desc', work.desc))
  // Keep the text outside the link so dragging and long-pressing select it.
  card.append(link, body)
  const meta = element('div', 'meta')
  meta.append(element('span', 'type-tag', work.type))
  if (work.links?.length) {
    const links = element('div', 'versions')
    for (const [label, url] of work.links) {
      const option = directLink(url, label)
      option.setAttribute('aria-label', work.title + ' · ' + label)
      links.append(option)
    }
    meta.append(links)
  }
  card.append(meta)
  return card
}

function normalize(text) {
  return text.normalize('NFKC').toLowerCase().trim()
}

// Project names also identify the three standalone sections.
const entries = works.map(work => {
  const group = areas.includes(work.project) ? work.project : 'Works'
  const mode = coverMode(work)
  const terms = [group, group === 'Methodology' ? '方法论' : '', work.project, work.type, work.highlight, mode, work.title, work.desc, work.keywords,
    ...(work.links || []).map(([label]) => label)]
  return {work, group, mode, node:project(work, mode), text:normalize(terms.join(' '))}
})
const modes = new Set(entries.map(entry => entry.mode))
const portfolio = entries.filter(entry => entry.group === 'Works')
function countsFor(key, items) {
  const counts = new Map()
  for (const {work} of items) counts.set(work[key], (counts.get(work[key]) || 0) + 1)
  return counts
}
const projectCounts = countsFor('project', portfolio)

function showResults(alignToTabs = false) {
  const layout = document.querySelector('#works')
  if (alignToTabs || layout.getBoundingClientRect().top < document.querySelector('.topbar').getBoundingClientRect().bottom) {
    layout.scrollIntoView({behavior:'instant'})
  }
  // A short result list can bring the footer into view after a jump or filter change.
  const gap = document.querySelector('.footer').getBoundingClientRect().top - window.innerHeight
  if (gap < 0) window.scrollBy({top:Math.floor(gap), behavior:'instant'})
}

function closeFilter(restoreFocus = false) {
  if (!openFilter) return
  const {trigger, menu} = openFilter
  openFilter = null
  menu.hidden = true
  trigger.setAttribute('aria-expanded', 'false')
  if (restoreFocus) trigger.focus({preventScroll:true})
}

function dropdown(trigger, onChange, labels = {}) {
  const menu = document.getElementById(trigger.getAttribute('aria-controls'))
  const caption = trigger.querySelector('span')
  const allLabel = caption.textContent
  const labelFor = key => labels[key] || key || allLabel
  function open() {
    closeFilter()
    openFilter = {trigger, menu}
    const box = trigger.getBoundingClientRect()
    const below = window.innerHeight - box.bottom - 16
    const above = box.top - document.querySelector('.topbar').getBoundingClientRect().bottom - 16
    const flip = below < Math.min(330, menu.children.length * 40 + 12) && above > below
    menu.classList.toggle('above', flip)
    menu.style.maxHeight = Math.min(330, Math.max(100, flip ? above : below)) + 'px'
    menu.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    const current = menu.querySelector('[aria-selected=true]')
    current.focus({preventScroll:true})
    menu.scrollTop = current.offsetTop - (menu.clientHeight - current.offsetHeight) / 2
  }
  trigger.onclick = () => menu.hidden ? open() : closeFilter()
  trigger.onkeydown = event => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      open()
    }
  }
  menu.onkeydown = event => {
    const options = [...menu.children]
    const i = options.indexOf(event.target)
    const next = {ArrowDown:i + 1, ArrowUp:i - 1, Home:0, End:options.length - 1}[event.key]
    if (next !== undefined) {
      event.preventDefault()
      options[(next + options.length) % options.length].focus()
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      closeFilter(true)
    }
  }
  function select(value) {
    const label = labelFor(value)
    trigger.classList.toggle('has-value', Boolean(value))
    caption.textContent = label
    trigger.setAttribute('aria-label', trigger.title + ', ' + label)
    for (const option of menu.children) {
      option.setAttribute('aria-selected', String(option.value === value))
    }
  }
  function populate(counts, value) {
    menu.replaceChildren()
    const total = [...counts.values()].reduce((sum, n) => sum + n, 0)
    for (const [key, count] of [['', total], ...counts]) {
      const option = element('button', 'filter-option')
      option.setAttribute('role', 'option')
      option.tabIndex = -1
      option.value = key
      option.append(element('span', '', labelFor(key)), element('span', 'n', String(count)))
      option.onclick = () => {
        closeFilter(true)
        onChange(key)
        showResults()
      }
      menu.append(option)
    }
    select(value)
  }
  return {populate, select}
}

const projectPicker = dropdown(projectFilter, value => switchView('Works', value, true))
const typePicker = dropdown(typeFilter, value => {
  activeType = value
  typePicker.select(value)
  render()
}, {
  '交互原型': 'Prototypes',
  '设计系统与规范': 'Design Systems',
  '用户与竞品研究': 'Research',
  '可视化工具': 'Visualizations',
  '技术解读': 'Technical Guides',
  '产品方案': 'Product Proposals',
  '品牌设计': 'Brand Design'
})
projectPicker.populate(projectCounts, '')
document.addEventListener('pointerdown', event => {
  if (openFilter && !openFilter.trigger.parentElement.contains(event.target)) closeFilter()
})
window.addEventListener('resize', () => closeFilter(true))

function render() {
  const query = normalize(search.value)
  const words = query.split(/\s+/)
  // Search spans every section. Clearing it restores the user's previous filters.
  filters.hidden = area !== 'Works' || Boolean(query)
  for (const button of primary.children) {
    button.setAttribute('aria-pressed', String(!query && button.dataset.area === area))
  }
  const groups = new Map()
  for (const {work, group, mode, node, text} of entries) {
    if (query) {
      if (!words.every(word => modes.has(word) ? mode === word : text.includes(word))) continue
    } else {
      if (group !== area) continue
      if (selected && selected !== work.project) continue
      if (area === 'Works' && activeType && work.type !== activeType) continue
    }
    if (!groups.has(work.project)) groups.set(work.project, [])
    groups.get(work.project).push(node)
  }
  // Works can contain several projects. Match the first visible group and keep its color during search.
  if (heroNote && !query && groups.size) heroNote.dataset.project = groups.keys().next().value
  const content = document.createDocumentFragment()
  for (const [heading, cards] of groups) {
    const section = element('section', 'collection')
    const grid = element('div', 'grid')
    grid.append(...cards)
    section.append(element('h2', '', heading), grid)
    content.append(section)
  }
  gallery.replaceChildren(content)
  empty.hidden = groups.size > 0
  searchCount.hidden = !query || !groups.size
  searchCount.textContent = searchCount.hidden ? '' : '找到 ' + gallery.querySelectorAll('.card').length + ' 项作品'
}

function switchView(nextArea, category = '', keepType = false) {
  closeFilter()
  collapseSearch()
  area = nextArea
  selected = category
  projectPicker.select(selected)
  const items = selected ? portfolio.filter(({work}) => work.project === selected) : portfolio
  const types = countsFor('type', items)
  if (!keepType || !types.has(activeType)) activeType = ''
  typePicker.populate(types, activeType)
  render()
}

function tab(name, count) {
  const button = element('button', 'navitem')
  button.append(element('span', 'lab', name), element('span', 'n', String(count)))
  return button
}

for (const name of areas) {
  const button = tab(name, entries.filter(entry => entry.group === name).length)
  button.dataset.area = name
  button.onclick = () => { switchView(name); showResults() }
  primary.append(button)
}

function collapseSearch() {
  searchOpen.setAttribute('aria-expanded', 'false')
  search.hidden = searchClose.hidden = true
  search.value = ''
}
searchOpen.onclick = () => {
  closeFilter()
  searchOpen.setAttribute('aria-expanded', 'true')
  search.hidden = searchClose.hidden = false
  search.focus({preventScroll:true})
}
searchClose.onclick = () => {
  collapseSearch()
  render()
  searchOpen.focus({preventScroll:true})
  showResults()
}
search.oninput = () => { render(); showResults() }
search.onkeydown = event => {
  if (event.isComposing) return
  if (event.key === 'Escape') {
    event.preventDefault()
    searchClose.click()
  } else if (event.key === 'Enter' && search.value.trim()) {
    event.preventDefault()
    showResults(true)
    gallery.querySelector('.direct')?.focus({preventScroll:true})
  }
}
document.addEventListener('pointerdown', event => {
  if (!search.hidden && !search.value.trim() && !search.parentElement.contains(event.target)) collapseSearch()
})
for (const brand of document.querySelectorAll('.wordmark')) {
  brand.onclick = () => switchView('Works')
}
for (const list of document.querySelectorAll('.footer-links')) {
  const isArea = list.dataset.links === 'area'
  for (const name of isArea ? areas : projectCounts.keys()) {
    const button = element('button', '', name)
    button.onclick = () => {
      if (isArea) switchView(name)
      else switchView('Works', name)
      const target = isArea ? primary.querySelector('[aria-pressed=true]') : projectFilter
      target.focus({preventScroll:true})
      showResults(true)
    }
    list.append(button)
  }
}
document.querySelector('.clear').onclick = () => {
  search.value = ''
  render()
  search.focus()
}
switchView('Works')
