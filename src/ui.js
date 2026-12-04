import { Vector3 } from 'three'
import { CHAPTERS, PARTS, SOURCES } from './content.js'

const $ = id => document.getElementById(id)
const el = (tag, cls, text) => {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}

export function createUI(on) {
  const panel = $('panel'), card = $('card'), labels = $('labels'), rail = $('rail')
  let tags = []
  let openIdx = -1
  let counter = 0
  let panelRect = null, rectAge = 0

  const ticks = CHAPTERS.map((ch, i) => {
    const b = el('button', 'tick' + (i && CHAPTERS[i - 1].part !== ch.part ? ' gap' : ''))
    b.setAttribute('aria-label', ch.short)
    b.append(el('span', '', ch.short))
    b.onclick = () => on.go(i)
    rail.append(b)
    return b
  })

  const list = $('src-list')
  for (const [name, url] of SOURCES) {
    const li = el('li')
    if (url) {
      const a = el('a', '', name)
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener'
      li.append(a)
    } else li.textContent = name
    list.append(li)
  }

  function closeCard(silent) {
    if (openIdx < 0) return false
    openIdx = -1
    card.classList.add('hide')
    document.body.classList.remove('carded')
    tags.forEach(t => t.btn.classList.remove('sel'))
    panel.querySelectorAll('.chip').forEach(c => c.classList.remove('sel'))
    if (!silent) on.unfocus()
    return true
  }

  function openCard(i) {
    if (openIdx === i) return closeCard()
    const m = tags[i].mark
    openIdx = i
    $('c-role').textContent = m.card.role
    $('c-title').textContent = m.card.title
    $('c-text').textContent = m.card.text
    card.classList.remove('hide')
    document.body.classList.add('carded')
    card.classList.remove('in')
    void card.offsetWidth
    card.classList.add('in')
    tags.forEach((t, k) => t.btn.classList.toggle('sel', k === i))
    panel.querySelectorAll('.chip').forEach((c, k) => c.classList.toggle('sel', k === i))
    on.focus(m.p)
  }
  $('c-x').onclick = () => closeCard()

  function show(i) {
    closeCard(true)
    const ch = CHAPTERS[i]
    clearInterval(counter)
    $('part').textContent = PARTS[ch.part]
    $('p-date').textContent = ch.date
    $('p-title').textContent = ch.title
    $('p-text').textContent = ch.text
    const stat = $('p-stat')
    stat.hidden = !ch.stat
    if (ch.stat) {
      const num = $('p-num')
      $('p-unit').textContent = ch.stat.u
      $('p-cap').textContent = ch.stat.c
      num.textContent = ch.stat.v
      if (ch.stat.count) {
        const t0 = performance.now()
        num.textContent = '1'
        counter = setInterval(() => {
          const k = Math.min(1, Math.max(0, (performance.now() - t0 - 500) / 2600))
          num.textContent = Math.max(1, Math.round(ch.stat.v * (1 - Math.pow(1 - k, 2.4))))
          if (k >= 1) clearInterval(counter)
        }, 33)
      }
    }
    const q = $('p-quote')
    q.hidden = !ch.quote
    if (ch.quote) {
      $('q-t').textContent = '«' + ch.quote.t + '»'
      $('q-by').textContent = ch.quote.by
    }
    const chips = $('p-chips')
    chips.textContent = ''
    labels.textContent = ''
    tags = (ch.marks || []).map((mark, k) => {
      const chip = el('button', 'chip', mark.name)
      chip.onclick = () => openCard(k)
      chips.append(chip)
      const btn = el('button', 'tag', mark.name)
      btn.onclick = () => openCard(k)
      const line = el('i', 'leader'), dot = el('b', 'dot')
      dot.onclick = () => openCard(k)
      labels.append(line, dot, btn)
      return { mark, btn, line, dot, v: new Vector3(), w: 0, h: 0 }
    })
    chips.hidden = !tags.length
    const names = $('p-names')
    names.textContent = ''
    names.hidden = !ch.names
    ch.names?.forEach((n, k) => {
      const s = el('span', '', n)
      s.style.animationDelay = 0.9 + k * 0.22 + 's'
      names.append(s)
    })
    $('p-end').hidden = i !== CHAPTERS.length - 1
    $('b-prev').disabled = i === 0
    $('b-next').disabled = i === CHAPTERS.length - 1
    $('num').textContent = String(i + 1).padStart(2, '0') + ' / ' + CHAPTERS.length
    ticks.forEach((t, k) => {
      t.classList.toggle('on', k === i)
      t.classList.toggle('done', k < i)
    })
    panel.classList.remove('in')
    void panel.offsetWidth
    panel.classList.add('in')
    panel.scrollTop = 0
    rectAge = 0
    labels.classList.remove('in')
    void labels.offsetWidth
    labels.classList.add('in')
  }

  // Подписи с выносками: проецируем точки на экран и разводим, чтобы не налезали
  function place(camera) {
    if (!tags.length) return
    const w = window.innerWidth, h = window.innerHeight
    if (rectAge-- <= 0) {
      panelRect = panel.getBoundingClientRect()
      rectAge = 20
    }
    const vis = []
    for (const t of tags) {
      t.v.set(...t.mark.p).project(camera)
      t.x = ((t.v.x + 1) / 2) * w
      t.y = ((1 - t.v.y) / 2) * h
      const inPanel = panelRect && t.x < panelRect.right - 8 && t.y > panelRect.top && t.x > panelRect.left - 40
      t.hidden = t.v.z > 1 || t.x < 6 || t.x > w - 6 || t.y < 100 || t.y > h - 96 || inPanel
      if (!t.w) { t.w = t.btn.offsetWidth; t.h = t.btn.offsetHeight }
      if (!t.hidden) vis.push(t)
    }
    vis.sort((a, b) => b.y - a.y)
    const done = []
    for (const t of vis) {
      let left = Math.min(w - t.w - 8, Math.max(8, t.x - t.w / 2))
      let top = t.y - 34 - t.h
      for (let guard = 0; guard < 8; guard++) {
        const hit = done.find(o => left < o.left + o.w + 8 && left + t.w + 8 > o.left && top < o.top + o.h + 6 && top + t.h + 6 > o.top)
        if (!hit) break
        top = hit.top - t.h - 8
      }
      top = Math.max(h < 500 ? 50 : 76, top)
      t.left = left
      t.top = top
      done.push(t)
    }
    for (const t of tags) {
      const off = t.hidden
      t.btn.classList.toggle('off', off)
      t.line.classList.toggle('off', off)
      t.dot.classList.toggle('off', off)
      if (off) continue
      t.btn.style.transform = `translate(${t.left.toFixed(1)}px, ${t.top.toFixed(1)}px)`
      const y0 = t.top + t.h
      t.line.style.transform = `translate(${t.x.toFixed(1)}px, ${y0.toFixed(1)}px)`
      t.line.style.height = Math.max(0, t.y - y0).toFixed(1) + 'px'
      t.dot.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px)`
    }
  }

  function wipe(onOff, inter) {
    const w = $('wipe')
    if (onOff) {
      w.classList.toggle('titled', !!inter)
      $('w-k').textContent = inter?.k || ''
      $('w-t').textContent = inter?.t || ''
      $('w-s').textContent = inter?.s || ''
    }
    w.classList.toggle('on', onOff)
  }

  const modal = (id, show) => $(id).classList.toggle('hide', !show)
  for (const m of document.querySelectorAll('.modal')) m.onclick = e => { if (e.target === m || e.target.closest('.x')) m.classList.add('hide') }

  $('b-next').onclick = () => on.step(1)
  $('b-prev').onclick = () => on.step(-1)
  $('b-restart').onclick = () => on.go(0)
  $('b-src').onclick = () => modal('sources', true)
  $('b-help').onclick = () => modal('help', true)

  return {
    show, place, wipe, closeCard,
    closeModals() {
      const open = [...document.querySelectorAll('.modal:not(.hide)')]
      open.forEach(m => m.classList.add('hide'))
      return open.length > 0
    },
    help: () => modal('help', true),
    started() {
      $('intro').classList.add('gone')
      document.body.classList.add('started')
    },
    resized() {
      rectAge = 0
      tags.forEach(t => (t.w = 0))
    },
    progress(k) { $('bar').style.width = Math.round(k * 100) + '%' },
    ready() { $('loader').classList.add('gone') },
    fail(msg) { $('load-note').textContent = msg },
  }
}
