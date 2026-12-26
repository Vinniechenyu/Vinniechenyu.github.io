const gallery = document.querySelector('#gallery')
const heroNote = document.querySelector('.hero-note')
const search = document.querySelector('#q')
const searchOpen = document.querySelector('#search-open')
const searchClose = document.querySelector('#search-close')
const searchCount = document.querySelector('#search-count')
const empty = document.querySelector('.empty')
const primary = document.querySelector('.primary')
const sectionBar = document.querySelector('.section-bar')
const sectionTitle = sectionBar.querySelector('h2')
const workViews = document.querySelector('.work-views')
const viewButtons = workViews.querySelectorAll('button')
const filters = document.querySelector('.filters')
const projectBack = document.querySelector('.project-back')
const projectFilter = document.querySelector('#project')
const typeFilter = document.querySelector('#type')
let openFilter = null
let activeType = ''
const areas = ['Works', 'Patterns', 'Skills', 'Methodology', 'Tools']
const areaKeywords = {Methodology:'方法论', Tools:'工具'}
let area = 'Works'
let worksView = 'folders'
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
  if (work.project === 'Tools' || work.type === '交互原型' || work.type === '可视化工具') return '可交互'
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
  img.fetchPriority = 'low'
  // Preview URLs stay cacheable across deployments. New works can use the original alone.
  img.onerror = () => {
    img.onerror = null
    img.src = 'assets/screens/' + work.cover
  }
  img.src = 'assets/previews/' + work.cover.replace(/\.\w+$/, '.webp')
  img.alt = ''
  shot.append(img, element('span', 'cover-mode', mode))
  link.append(shot)
  const body = element('div', 'body')
  const title = element('h3', '', work.title)
  if (work.highlight) {
    card.dataset.highlight = work.highlight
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
  if (work.analysisThrough) {
    const date = element('time', 'analysis-date', '分析截至 ' + work.analysisThrough)
    date.dateTime = work.analysisThrough
    meta.append(date)
  }
  card.append(meta)
  return card
}

function normalize(text) {
  return text.normalize('NFKC').toLowerCase().trim()
}

// Project names also identify standalone sections.
const entries = works.map(work => {
  const group = areas.includes(work.project) ? work.project : 'Works'
  const mode = coverMode(work)
  const terms = [group, areaKeywords[group], work.project, work.type, work.highlight, work.analysisThrough, mode, work.title, work.desc, work.keywords,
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
const folderInfo = {
  AgentSpace: {icon:'agentspace', desc:'面向内部研发团队、沉淀与复用 Agent Harness工程实践的团队级协作产品'},
  CodeAgent: {icon:'codeagent', desc:'面向内部研发的AI Coding 工具-CodeAgent客户端及控制台'},
  'CodeArts Agent': {icon:'codearts', title:'CodeArts Agent（码道）', desc:'面向专业开发者、全民开发者与企业研发团队的Coding Agent产品'},
  PyPTO: {icon:'pypto', logo:'pypto-160', desc:'融合算子开发与可视化调试调优工具'},
  'AI Infra': {icon:'infra', desc:'AI基础设施 ｜面向昇腾的可解释、可观测体系'}
}
// Keep the picker in folder order and append any projects without custom covers.
const counts = countsFor('project', portfolio)
const projectCounts = new Map()
for (const name of new Set([...Object.keys(folderInfo), ...counts.keys()])) {
  if (counts.has(name)) projectCounts.set(name, counts.get(name))
}

function projectHash(name) {
  return '#project/' + encodeURIComponent(name)
}

function linkedProject() {
  return [...projectCounts.keys()].find(name => projectHash(name) === location.hash) || ''
}

function projectLogo(info) {
  const icon = element('img', 'project-logo')
  icon.src = 'assets/projects/' + (info.logo || info.icon) + '.png'
  icon.dataset.logo = info.icon
  icon.alt = ''
  return icon
}

function projectFolder(name) {
  const items = portfolio.filter(({work}) => work.project === name)
  const info = folderInfo[name]
  const title = info?.title || name
  const folder = element('a', 'folder')
  folder.href = projectHash(name)
  folder.dataset.project = name
  folder.setAttribute('aria-label', title + '，' + items.length + ' 件作品')
  const back = element('span', 'folder-back')
  back.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 3; i++) {
    back.append(element('span', 'folder-sheet'))
  }
  const pocket = element('span', 'folder-front')
  if (info) {
    const icon = projectLogo(info)
    icon.classList.add('folder-logo')
    pocket.append(icon)
  }
  pocket.append(element('span', 'folder-name', title))
  if (info?.desc) {
    const summary = element('span', 'folder-summary', info.desc)
    summary.id = 'folder-summary-' + info.icon
    folder.setAttribute('aria-describedby', summary.id)
    pocket.append(summary)
  }
  const tags = element('span', 'folder-tags')
  for (const mode of modes) {
    const count = items.filter(item => item.mode === mode).length
    if (!count) continue
    const tag = element('span', 'folder-count', mode)
    tag.append(element('span', 'n', String(count)))
    tags.append(tag)
  }
  pocket.append(tags)
  folder.append(back, pocket)
  return folder
}

const folders = element('div', 'folders')
for (const name of projectCounts.keys()) folders.append(projectFolder(name))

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
    const current = menu.querySelector('[aria-selected=true]') || menu.firstElementChild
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
    for (const [key, count] of counts) {
      const option = element('button', 'filter-option')
      option.setAttribute('role', 'option')
      option.tabIndex = -1
      option.value = key
      const label = element('span', '', labelFor(key))
      if (trigger === projectFilter && folderInfo[key]) label.prepend(projectLogo(folderInfo[key]))
      option.append(label, element('span', 'n', String(count)))
      option.onclick = () => {
        closeFilter(true)
        onChange(key)
        if (!filters.hidden) showResults()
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
  const browsingWorks = !query && area === 'Works'
  const worksOverview = browsingWorks && !selected
  const folderIndex = worksOverview && worksView === 'folders'
  sectionBar.hidden = Boolean(query)
  sectionTitle.textContent = area
  workViews.hidden = !worksOverview
  filters.hidden = !browsingWorks || folderIndex
  projectBack.hidden = !selected
  filters.classList.toggle('in-project', Boolean(selected))
  if (worksOverview) {
    gallery.setAttribute('role', 'tabpanel')
    gallery.setAttribute('aria-labelledby', worksView + '-tab')
    for (const button of viewButtons) {
      const active = button.dataset.view === worksView
      button.setAttribute('aria-selected', String(active))
      button.tabIndex = active ? 0 : -1
    }
  } else {
    gallery.removeAttribute('role')
    gallery.removeAttribute('aria-labelledby')
  }
  for (const button of primary.children) {
    button.setAttribute('aria-pressed', String(!query && button.dataset.area === area))
  }
  if (folderIndex) {
    if (heroNote) heroNote.dataset.project = portfolio[0]?.work.project || 'Works'
    gallery.replaceChildren(folders)
    empty.hidden = searchCount.hidden = true
    searchCount.textContent = ''
    return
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
  const headings = browsingWorks ? [...projectCounts.keys()].filter(name => groups.has(name)) : [...groups.keys()]
  if (heroNote && !query) heroNote.dataset.project = headings[0] || area
  const content = document.createDocumentFragment()
  if (!query && area === 'Tools' && !groups.size) {
    content.append(element('p', 'tools-empty', '暂无工具'))
  }
  for (const heading of headings) {
    const section = element('section', 'collection')
    const grid = element('div', 'grid')
    grid.append(...groups.get(heading))
    if (query || worksOverview) {
      const info = folderInfo[heading]
      const title = element('h2', query ? '' : 'project-heading', info?.title || heading)
      if (info) title.prepend(projectLogo(info))
      section.append(title)
    } else section.setAttribute('aria-label', heading)
    section.append(grid)
    content.append(section)
  }
  gallery.replaceChildren(content)
  const firstGrid = gallery.querySelector('.grid')
  if (firstGrid) {
    const columns = Number(getComputedStyle(firstGrid).getPropertyValue('--columns'))
    for (const img of [...firstGrid.querySelectorAll('.screen')].slice(0, columns)) {
      img.fetchPriority = 'high'
      img.loading = 'eager'
    }
  }
  empty.hidden = gallery.childElementCount > 0
  searchCount.hidden = !query || !groups.size
  searchCount.textContent = searchCount.hidden ? '' : '找到 ' + gallery.querySelectorAll('.card').length + ' 项作品'
}

function switchView(nextArea, category = '', keepType = false) {
  closeFilter()
  collapseSearch()
  if (category && linkedProject() !== category) {
    if (selected) history.replaceState(null, '', projectHash(category))
    else history.pushState(null, '', projectHash(category))
  } else if (!category && linkedProject()) {
    history.replaceState(null, '', location.pathname + location.search)
  }
  area = nextArea
  selected = category
  projectPicker.select(selected)
  const items = selected ? portfolio.filter(({work}) => work.project === selected) : portfolio
  const types = countsFor('type', items)
  if (!keepType || !types.has(activeType)) activeType = ''
  typePicker.populate([['', items.length], ...types], activeType)
  render()
}

function returnToProjects() {
  const previous = selected
  switchView('Works')
  showResults()
  if (worksView === 'grid') {
    projectFilter.focus({preventScroll:true})
    return
  }
  const folder = folders.querySelector(`[data-project="${CSS.escape(previous)}"]`)
  folder?.focus({preventScroll:true})
  folder?.scrollIntoView({block:'nearest', behavior:'instant'})
}
projectBack.onclick = returnToProjects
for (const button of viewButtons) {
  button.onclick = () => {
    if (worksView === button.dataset.view) return
    worksView = button.dataset.view
    switchView('Works')
    showResults()
  }
}
workViews.onkeydown = event => {
  const tabs = [...viewButtons]
  const current = tabs.indexOf(event.target)
  const next = {ArrowLeft:current - 1, ArrowRight:current + 1, Home:0, End:tabs.length - 1}[event.key]
  if (next === undefined) return
  event.preventDefault()
  const target = tabs[(next + tabs.length) % tabs.length]
  target.focus({preventScroll:true})
  target.click()
}
window.addEventListener('hashchange', () => {
  const name = linkedProject()
  if (name) {
    switchView('Works', name)
    projectBack.focus({preventScroll:true})
    showResults()
  } else if (selected) {
    returnToProjects()
  }
})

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
// Keep the current folder's URL when scrolling to the top of a long gallery.
document.querySelector('.footer-base a[href="#home"]').onclick = event => {
  if (!selected) return
  event.preventDefault()
  window.scrollTo({top:0})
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
switchView('Works', linkedProject())
