'use strict'
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  g = canvas.getContext('2d'),
  W = 960,
  H = 540
const keys = new Set(),
  touches = new Map(),
  storeKey = 'neonRelayV1'
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  sq = (x) => x * x
let save = {}
try {
  save = JSON.parse(localStorage.getItem(storeKey)) || {}
} catch {}
function persist() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(save))
  } catch {}
}
let cache, arena
let state = 'title',
  level = 0,
  blocks,
  stars,
  foes,
  shots,
  p,
  cam = 0,
  world,
  time = 0,
  clock = 0,
  particles = [],
  checkpoint = 0,
  boss,
  portal,
  notice = '',
  noticeTime = 0,
  respawn = 0,
  buffer = 0,
  flash = 0,
  dead = 0,
  session = 0
let ac,
  sound = false,
  beat = -1
function music() {
  const i = Math.floor(time * 4)
  if (!sound || i === beat) return
  beat = i
  let root = [146.83, 116.54, 174.61, 130.81][Math.floor(i / 8) % 4]
  if (i % 2 === 0) tone(root / 2, 0.32, 'triangle', 0.06)
  tone(root * [2, 3, 4, 3, 2, 4, 3, 6][i % 8], 0.21, 'sine', 0.027)
}
function tone(freq, dur = 0.09, type = 'square', vol = 0.032) {
  if (!sound || !ac) return
  const o = ac.createOscillator(),
    a = ac.createGain(),
    t = ac.currentTime
  o.type = type
  o.frequency.value = freq
  o.connect(a)
  a.connect(ac.destination)
  a.gain.setValueAtTime(vol, t)
  a.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.start()
  o.stop(t + dur)
}
function audio() {
  try {
    ac = ac || new AudioContext()
    ac.resume()
    sound = !sound
    $('#sound').textContent = sound ? 'Звук вкл.' : 'Звук выкл.'
    tone(660)
  } catch {}
}
function notify(s, d = 2) {
  notice = s
  noticeTime = d
}
function burst(x, y, color, n = 12) {
  for (let i = 0; i < n; i++)
    particles.push({
      x,
      y,
      vx: Math.random() * 260 - 130,
      vy: -Math.random() * 200,
      life: 0.26 + Math.random() * 0.45,
      color,
    })
}
function clearKeys() {
  keys.clear()
  touches.clear()
  buffer = 0
}
function menu(tag, heading, copy, actions) {
  clearKeys()
  $('#menu').dataset.page = state
  $('#menu').hidden = false
  $('#tag').textContent = tag
  $('h1').className = state === 'title' ? '' : 'compact'
  $('h1').innerHTML = heading
  $('#copy').textContent = copy
  $('#actions').replaceChildren()
  for (const [title, fn] of actions) {
    const b = document.createElement('button')
    b.textContent = title
    b.onclick = () => {
      tone(540)
      fn()
    }
    $('#actions').append(b)
  }
}
function title() {
  state = 'title'
  build(0)
  const options = [
    [save.current ? 'Продолжить' : 'Играть', () => start(save.current?.level || 0, !!save.current)],
    ['Маршрут', () => select()],
    ['Магазин ♦ ' + save.wallet, () => shop()],
    ['Управление', help],
  ]
  menu(
    'NOVAEKH  /  ARCADE',
    'NEON<br><span>RELAY</span>',
    'Пронеси сигнал через 15 районов. Спаси город от трёх стражей сети.',
    options,
  )
}
function help() {
  state = 'help'
  menu(
    'КАК ИГРАТЬ',
    'Кот на связи',
    'A/D или ← → — бег. Пробел или ↑ дважды — двойной прыжок. Зажми X или ◎ для огня. Shift или » — рывок сквозь врагов. Прыгай на мобов сверху. У флага восстанавливается здоровье. В мастерской можно сменить оружие даже на паузе.',
    [
      ['Назад', title],
      ['Звук вкл./выкл.', audio],
    ],
  )
}
function select(page = Math.floor((save.current?.level ?? save.open ?? 0) / 5)) {
  state = 'select'
  menu('ГЛАВА ' + (page + 1) + ' / 3', chapters[page], 'Лучший сбор  ♦  /  время прохождения', [])
  for (let i = page * 5; i < page * 5 + 5; i++) {
    const b = document.createElement('button')
    b.disabled = i > (save.open || 0)
    const total = levels[i][5].filter((row, j) => j && !['flag', 'end', 'boss'].includes(row[3])).length
    b.innerHTML =
      String(i + 1).padStart(2, '0') +
      '　' +
      levels[i][0] +
      '<em>' +
      (b.disabled
        ? 'Закрыто'
        : '♦ ' +
          (save.records[i] || 0) +
          '/' +
          total +
          (save.times[i] ? '　' + save.times[i] + ' с' : '')) +
      '</em>'
    b.onclick = () => start(i, save.current?.level === i)
    $('#actions').append(b)
  }
  for (const [label, fn] of [
    ['‹', () => select((page + 2) % 3)],
    ['Меню', title],
    ['›', () => select((page + 1) % 3)],
  ]) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = fn
    $('#actions').append(b)
  }
}
function pauseMenu() {
  state = 'pause'
  menu(
    'ПАУЗА',
    levels[level][0],
    'Флаги сохраняют маршрут. Кристаллы и покупки остаются после перезапуска.',
    [
      ['Продолжить', resume],
      ['Магазин ♦ ' + save.wallet, () => shop(pauseMenu)],
      ['Заново', () => start(level)],
      ['Меню', title],
      ['Звук вкл./выкл.', audio],
    ],
  )
}
function pause() {
  if (state === 'pause') return resume()
  if (state === 'play') pauseMenu()
}
function resume() {
  clearKeys()
  state = 'play'
  $('#menu').hidden = true
  $('#pause').blur()
  $('#hudPause').blur()
}
function build(i) {
  arena = arenas[i] ? { waves: arenas[i], round: 0, wait: 1 } : null
  level = i
  blocks = []
  stars = []
  foes = []
  shots = []
  particles = []
  boss = null
  time = 0
  checkpoint = 0
  dead = 0
  session = 0
  respawn = 0
  flash = 0
  noticeTime = 0
  let x = 0
  levels[i][5].forEach(([w, y, gap = 0, type = ''], j) => {
    if (arena && type === 'end') w = 790
    x += gap
    const b = { x, w, y, base: y, type, j, phase: j * 2.1, fall: -1 }
    blocks.push(b)
    if (health[type]) foes.push(enemy(b))
    if (type === 'boss') {
      const rank = Math.floor(i / 5)
      boss = { x: x + 710, y: y - 128, base: x + 710, rank, max: 24 + rank * 6 }
    }
    if (j && type !== 'flag' && type !== 'end' && type !== 'boss')
      stars.push({ b, x: x + w / 2, y: y - 64, got: false })
    if (type === 'end' || type === 'boss') portal = { x: x + w - 84, y }
    x += w
  })
  world = x
  const perch = blocks.find((b) => b.type === 'spring') || blocks[2]
  cache = { x: perch.x + perch.w * 0.65, y: perch.base - 178, got: !!save.caches[i] }
  spawn()
}
function spawn() {
  let b = blocks[checkpoint]
  p = {
    x: b.x + 66,
    y: b.y,
    vx: 0,
    vy: 0,
    dir: 1,
    ground: b,
    jumps: 0,
    coyote: 0.1,
    hp: maxHP(),
    inv: 1.2,
    cd: 0,
    dash: 0,
    cool: 0,
  }
  cam = clamp(p.x - 276, 0, world - W)
  shots = []
  buffer = 0
  for (let b of blocks)
    if (b.type === 'fall') {
      b.fall = -1
      b.y = b.base
    }
  if (arena && !arena.done) {
    foes = foes.filter((f) => !f.wave)
    arena.round = 0
    arena.wait = 1
    arena.active = false
  }
  if (boss) {
    boss.hp = boss.max
    boss.mark = null
    boss.cd = 1.6
    boss.cycle = 0
  }
}
function savePoint() {
  save.current = { level, checkpoint, got: stars.map((s) => s.got), dead, session }
  persist()
}
function start(i, continued = false) {
  let old = save.current
  build(i)
  if (continued && old?.level === i) {
    checkpoint = blocks[old.checkpoint] ? old.checkpoint : 0
    stars.forEach((s, j) => (s.got = !!old.got?.[j]))
    dead = old.dead || 0
    session = old.session || 0
    spawn()
  }
  resume()
  savePoint()
  notify(checkpoint ? 'Сигнал восстановлен' : hints[i], 3.6)
}
function finish() {
  const count = stars.filter((s) => s.got).length,
    last = level === levels.length - 1
  save.best ??= {}
  const bonus = save.best[level] === undefined ? 3 : 1
  save.wallet += bonus
  save.times[level] = Math.min(save.times[level] || Infinity, Math.ceil(session))
  save.best[level] = Math.max(save.best[level] || 0, count)
  save.open = Math.max(save.open || 0, Math.min(level + 1, levels.length - 1))
  save.current = last ? null : { level: level + 1, checkpoint: 0, got: [] }
  persist()
  tone(880, 0.6, 'triangle', 0.12)
  function results() {
    state = 'won'
    menu(
      last ? 'СИГНАЛ ДОСТАВЛЕН' : boss ? 'СТРАЖ ОТКЛЮЧЁН' : 'РАЙОН ПРОЙДЕН',
      last ? 'Город в сети!' : boss ? chapters[boss.rank + 1] : levels[level][0],
      'Сбор ' +
        count +
        '/' +
        stars.length +
        '  ·  ' +
        Math.ceil(session) +
        ' с  ·  Потери ' +
        dead +
        '  ·  Финиш +♦' +
        bonus,
      [
        [last ? 'Пройти снова' : 'Дальше', () => start(last ? 0 : level + 1)],
        ['Магазин ♦ ' + save.wallet, () => shop(results)],
        ['Повторить', () => start(level)],
        ['Меню', title],
      ],
    )
  }
  results()
}
function die() {
  if (respawn) return
  dead++
  respawn = 0.62
  tone(85, 0.38, 'sawtooth')
  burst(p.x, p.y - 20, '#ff66b7', 25)
}
function hurt() {
  if (p.inv > 0 || p.dash || respawn) return
  p.hp--
  p.inv = 1.4
  flash = 0.17
  tone(120, 0.16)
  if (!p.hp) die()
}
function press(k) {
  if (k === 'dash' && state === 'play' && !respawn && !p.cool && !keys.has(k)) {
    p.dash = 0.14
    p.cool = owns('boost') ? 0.8 : 1.4
    p.vy = 0
    p.dir = keys.has('left') ? -1 : keys.has('right') ? 1 : p.dir
    tone(320, 0.12, 'triangle')
  }
  if (k === 'jump' && !keys.has(k)) buffer = 0.15
  keys.add(k)
}
const bindings = {
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'jump',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyX: 'fire',
  KeyJ: 'fire',
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!e.repeat) {
      if (state === 'shop') $('#actions').lastElementChild.click()
      else if (['help', 'select'].includes(state)) title()
      else pause()
    }
    return
  }
  if (state !== 'play') {
    if (e.code === 'Enter' && e.target.tagName !== 'BUTTON' && !e.repeat && state !== 'shop')
      $('#actions button:enabled')?.click()
    return
  }
  let k = bindings[e.code]
  if (k) {
    e.preventDefault()
    if (!e.repeat) press(k)
  }
})
addEventListener('keyup', (e) => keys.delete(bindings[e.code]))
addEventListener('blur', () => {
  clearKeys()
  if (state === 'play') pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') pause()
})
document.querySelectorAll('[data-key]').forEach((b) => {
  b.onpointerdown = (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, b.dataset.key)
    press(b.dataset.key)
  }
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      (e) => {
        touches.delete(e.pointerId)
        if (![...touches.values()].includes(b.dataset.key)) keys.delete(b.dataset.key)
      }
})
$('#sound').onclick = audio
$('#pause').onclick = $('#hudPause').onclick = pause
$('#full').onclick = () =>
  $('#stage')
    .requestFullscreen?.()
    .catch(() => {})
$('#exit').onclick = () => document.exitFullscreen()
if (!document.fullscreenEnabled) $('#full').hidden = true
function shoot(x, y, vx, vy, enemy) {
  shots.push({ x, y, vx, vy, enemy, weapon: enemy ? null : save.weapon, life: 2.5 })
}
function tick(dt) {
  clock += dt
  if (state !== 'play') return
  particles = particles.filter((z) => {
    z.x += z.vx * dt
    z.y += z.vy * dt
    z.vy += 400 * dt
    return (z.life -= dt) > 0
  })
  if (respawn) {
    respawn = Math.max(0, respawn - dt)
    if (!respawn) {
      spawn()
      notify('Ещё попытка!', 1)
    }
    return
  }
  time += dt
  music()
  session += dt
  flash -= dt
  noticeTime -= dt
  p.inv -= dt
  p.cd -= dt
  buffer -= dt
  for (let b of blocks) {
    let oldY = b.y
    if (b.type === 'lift') b.y = b.base + Math.sin(time * 1.85 + b.phase) * 39
    if (b.type === 'fall' && b.fall >= 0) {
      b.fall += dt
      if (b.fall > 0.68) b.y = b.base + 880 * sq(b.fall - 0.68)
      if (b.fall > 2.6) {
        b.fall = -1
        b.y = b.base
      }
    }
    if (b === p.ground) {
      p.y += b.y - oldY
      if (b.y > 540) {
        die()
        return
      }
    }
  }
  p.cool = Math.max(0, p.cool - dt)
  p.dash = Math.max(0, p.dash - dt)
  let axis = Number(keys.has('right')) - Number(keys.has('left'))
  p.vx += clamp(axis * 309 - p.vx, -2300 * dt, 2300 * dt)
  if (axis && !p.dash) p.dir = axis
  if (p.dash) {
    p.vx = p.dir * 790
    p.vy = 0
    burst(p.x, p.y - 18, '#5ef2ff', 1)
  } else p.vx = clamp(p.vx, -309, 309)
  if (p.ground) p.coyote = 0.095
  else p.coyote -= dt
  if (!p.dash && buffer > 0 && (p.coyote > 0 || p.jumps < 2)) {
    p.jumps = p.coyote > 0 ? 1 : 2
    p.coyote = 0
    p.vy = p.jumps === 1 ? (p.ground?.type === 'spring' ? -825 : -595) : -545
    p.ground = null
    buffer = 0
    tone(p.jumps === 1 ? 370 : 560, 0.14, 'triangle', 0.09)
    burst(p.x, p.y, '#68faff', 7)
  }
  let old = p.y
  p.x = clamp(p.x + p.vx * dt, 15, world - 15)
  p.vy = Math.min(880, p.vy + 1570 * dt)
  p.y += p.vy * dt
  p.ground = null
  for (const b of blocks)
    if (
      p.x > b.x - 10 &&
      p.x < b.x + b.w + 10 &&
      p.vy >= 0 &&
      old <= b.y + 0.1 &&
      p.y >= b.y &&
      b.y < 530
    ) {
      p.y = b.y
      p.vy = 0
      p.ground = b
      p.jumps = 0
      if (b.type === 'fall' && b.fall < 0) b.fall = 0
      if (b.type === 'flag' && checkpoint < b.j && p.x > b.x + 32) {
        checkpoint = b.j
        p.hp = maxHP()
        savePoint()
        notify('Контрольная точка · здоровье восстановлено')
        tone(784, 0.28)
      }
      if (!p.dash && b.type === 'spike' && Math.abs(p.x - b.x - b.w / 2) < 38) {
        hurt()
        p.vy = -370
        p.ground = null
      }
    }
  if (p.y > 565) {
    die()
    return
  }
  if (p.y < 45) {
    p.y = 45
    p.vy = Math.max(0, p.vy)
  }
  for (const s of stars) {
    s.y = s.b.y - 65 + Math.sin(3 * time + s.x) * 5
    if (!s.got && Math.hypot(p.x - s.x, p.y - 21 - s.y) < (owns('magnet') ? 115 : 36)) {
      s.got = true
      collect()
      tone(980, 0.18, 'sine', 0.1)
      burst(s.x, s.y, '#ffdb6b')
    }
  }
  if (!cache.got && Math.hypot(p.x - cache.x, p.y - 21 - cache.y) < 38) {
    cache.got = true
    save.caches[level] = true
    save.wallet += 3
    savePoint()
    notify('Тайник найден · +♦3')
    tone(1200, 0.25)
    burst(cache.x, cache.y, '#60dfff', 24)
  }
  for (const b of blocks)
    if (
      b.type === 'beam' &&
      beamActive(b) &&
      Math.abs(p.x - b.x - b.w / 2) < 18 &&
      p.y > b.y - 92 &&
      p.y < b.y + 38
    )
      hurt()
  updateArena(dt)
  if (keys.has('fire') && p.cd <= 0) fire()
  for (const f of foes) if (f.hp) moveFoe(f, dt, old)
  if (boss?.hp) moveBoss(boss, dt)
  shots = shots.filter((s) => {
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.life -= dt
    if (s.life < 0 || s.y > 550 || s.y < 0) return false
    if (s.enemy) {
      if (Math.abs(s.x - p.x) < 18 && Math.abs(s.y - p.y + 20) < 23) {
        hurt()
        return false
      }
    } else
      for (let f of [...foes, boss])
        if (f && f.hp > 0 && Math.hypot(s.x - f.x, s.y - f.y) < (f === boss ? 48 : 23)) {
          if (s.weapon === 'frost' && f !== boss) f.slow = 1.6
          f.hp--
          burst(s.x, s.y, '#ff7dad', f.hp ? 4 : 17)
          if (!f.hp) {
            tone(235, 0.24)
            if (f === boss) {
              notify('Страж отключён · портал открыт')
              burst(f.x, f.y, '#ffe37e', 50)
            }
          }
          return false
        }
    return true
  })
  if (respawn) return
  if (
    Math.abs(p.x - portal.x) < 36 &&
    Math.abs(p.y - portal.y) < 58 &&
    (!boss || !boss.hp) &&
    (!arena || arena.done)
  )
    finish()
  cam += (clamp(p.x - 310, 0, world - W) - cam) * (1 - Math.exp(-7 * dt))
}
function box(x, y, w, h, c) {
  g.fillStyle = c
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
function circle(x, y, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
function poly(pts, c) {
  g.fillStyle = c
  g.beginPath()
  pts.forEach(([x, y]) => g.lineTo(x, y))
  g.closePath()
  g.fill()
}
function label(s, x, y, size = 16, c = '#fff', align = 'left') {
  g.fillStyle = c
  g.font = 'bold ' + size + 'px Arial'
  g.textAlign = align
  g.fillText(s, x, y)
}
function glow(x, y, r, c) {
  let a = g.createRadialGradient(x, y, 0, x, y, r)
  a.addColorStop(0, c)
  a.addColorStop(1, c.slice(0, 7) + '00')
  circle(x, y, r, a)
}
function seed(i) {
  let a = Math.sin(i * 93.13 + 5) * 6347
  return a - Math.floor(a)
}
function sky() {
  let [, top, mid, warm, cyan] = levels[level],
    sky = g.createLinearGradient(0, 0, 0, 510)
  sky.addColorStop(0, top)
  sky.addColorStop(0.52, mid)
  sky.addColorStop(0.78, warm)
  sky.addColorStop(1, top)
  box(0, 0, W, H, sky)
  for (let i = 0; i < 115; i++) {
    let x = (seed(i) * 1040 - cam * 0.045 + 2080) % 1040,
      y = seed(i + 139) * 264
    g.globalAlpha = 0.58 + 0.36 * Math.sin(clock * 2 + i)
    box(x, y, 2, 2, '#fff')
    if (i % 12 === 0) {
      box(x - 3, y, 8, 1, '#fff')
      box(x, y - 3, 1, 8, '#fff')
    }
  }
  g.globalAlpha = 1
  const chapter = Math.floor(level / 5)
  const sx = 723 - cam * 0.043,
    sy = 185
  if (chapter === 1) {
    for (let i = 0; i < 70; i++) {
      const y = 75 + Math.sin(i * 0.09 + clock * 0.4) * 32
      box(i * 14, y, 14, 60 + 30 * Math.sin(i * 0.15), '#6affd421')
    }
  }
  if (chapter === 2) {
    g.save()
    g.translate(sx, sy)
    g.rotate(-0.32)
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = warm + '88'
      g.lineWidth = 4 - i
      g.beginPath()
      g.ellipse(0, 0, 198 + i * 14, 45 + i * 6, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
  }
  glow(sx, sy, 224, warm + 'aa')
  let sun = g.createLinearGradient(0, 65, 0, 299)
  sun.addColorStop(0, '#fffab5')
  sun.addColorStop(0.45, warm)
  sun.addColorStop(1, '#ff4c97')
  g.save()
  g.beginPath()
  g.arc(sx, sy, 110, 0, Math.PI * 2)
  g.clip()
  box(sx - 111, sy - 111, 223, 115, sun)
  for (let i = 0; i < 10; i++) box(sx - 111, sy + 4 + i * 12, 223, 10 - i * 0.7, sun)
  g.restore()
  for (let i = 0; i < 15; i++) {
    let x = ((seed(i + 30) * 1220 + clock * (6 + (i % 5)) - cam * 0.1 + 2440) % 1220) - 170,
      y = 80 + seed(i + 52) * 197
    box(x, y, 55 + i * 4, 3, '#ffcded44')
    box(x + 28, y - 4, 34, 4, '#ffaada32')
  }
  for (let layer = 0; layer < 3; layer++) {
    let speed = [0.13, 0.29, 0.54][layer],
      width = [48, 73, 94][layer],
      offset = cam * speed
    for (let j = -1; j < Math.ceil(W / width) + 2; j++) {
      let i = j + Math.floor(offset / width),
        x = j * width - (offset % width),
        y = 310 + layer * 69 - seed(i + layer * 125) * 128
      let col = ['#41205f', '#241946', '#10112b'][layer]
      box(x, y, width - 3, 560 - y, col)
      box(x + 7, y - 9, 24, 10, col)
      if (i % 3 === 0) {
        box(x + 16, y - 40, 2, 40, col)
        box(x + 15, y - 42, 4, 4, '#ff849e')
      }
      box(x, y, width - 3, 3, layer === 0 ? '#ae5c9b' : '#654481')
      for (let m = 0; m < 4; m++)
        for (let n = 0; n < 9; n++)
          if (seed(i * 171 + m * 22 + n) > 0.54)
            box(
              x + 6 + (m * (width - 10)) / 4,
              y + 10 + n * 14,
              width / 8,
              4,
              [cyan + '72', '#ff75b988', '#ffb67a88'][(m + 10 + Math.abs(i)) % 3],
            )
      if (layer === 1 && i % 4 === 0) {
        box(x + 5, y + 9, 7, 88, '#e54da6')
        box(x + 6, y + 12, 2, 78, '#ffbbdb')
      }
    }
  }
  if (chapter)
    for (let i = 0; i < 74; i++) {
      const x = (seed(i) * 1000 + clock * 22 - cam * 0.24 + 3000) % 1000
      const y = (seed(i + 51) * 550 + clock * (25 + (i % 40))) % 550
      box(
        x,
        chapter === 1 ? y : 550 - y,
        (i % 3) + 1,
        (i % 3) + 1,
        chapter === 1 ? '#d9ffffaa' : '#ffb356cc',
      )
    }
  for (let i = 0; i < 4; i++) {
    let x = ((clock * 46 + i * 249 - cam * 0.2 + 1920) % 1150) - 100,
      y = 140 + seed(45 + i) * 130
    box(x, y, 26, 5, '#221942')
    box(x + 9, y - 4, 12, 4, '#221942')
    box(x + 11, y - 3, 8, 2, cyan)
    box(x - 9, y + 2, 10, 2, '#ffb649')
  }
}
function cat(x, y, scale = 1, dir = 1, run = false, jumping = false) {
  g.save()
  g.translate(Math.round(x), Math.round(y))
  g.scale(dir * scale, scale)
  let t = Math.floor(clock * 10) % 2,
    white = '#fff4df',
    shade = '#b6b1de',
    ink = '#191636'
  const pixel = (x, y, w, h, c) => box(x, y, w, h, c)
  pixel(-25, -17 + t * 2, 17, 6, shade)
  pixel(-27, -23 + t * 2, 6, 10, white)
  pixel(-11, -23, 22, 18, ink)
  pixel(-8, -20, 16, 13, '#5555b0')
  pixel(2, -19, 6, 9, '#71f8ed')
  pixel(-12, -7, 8, (run && t) || jumping ? 3 : 7, white)
  pixel(5, -7, 9, (run && !t) || jumping ? 3 : 7, white)
  pixel(-15, -25, 27, 6, save.scarf ? '#28eeca' : '#ff3f83')
  pixel(-26, -26 + t * 3, 13, 5, save.scarf ? '#49ffec' : '#ff5b83')
  pixel(-37, -29 + t * 4, 12, 5, save.scarf ? '#97ebff' : '#ff916e')
  if (save.scarf)
    for (let i = 0; i < 4; i++) pixel(-43 - 7 * i, -25 + Math.sin(clock * 6 + i) * 5, 2, 2, '#a9fff9')
  pixel(-12, -47, 6, 12, white)
  pixel(-6, -42, 5, 7, white)
  pixel(9, -47, 6, 12, white)
  pixel(4, -42, 5, 7, white)
  pixel(-10, -43, 3, 6, '#fb8ab4')
  pixel(10, -43, 3, 6, '#fb8ab4')
  pixel(-13, -37, 29, 14, white)
  pixel(-10, -25, 23, 3, shade)
  pixel(-5, -35, 22, 10, ink)
  pixel(0, -33, 4, 6, '#49ffef')
  pixel(11, -33, 3, 6, '#49ffef')
  pixel(-15, -34, 4, 9, '#6560b4')
  g.restore()
}
function shard(x, y) {
  glow(x, y, 22, '#ffce4e88')
  poly(
    [
      [x, y - 12],
      [x + 8, y],
      [x, y + 12],
      [x - 8, y],
    ],
    '#ffb137',
  )
  poly(
    [
      [x, y - 12],
      [x + 2, y],
      [x - 8, y],
    ],
    '#fffab8',
  )
  poly(
    [
      [x - 8, y],
      [x + 2, y],
      [x, y + 12],
    ],
    '#ffe472',
  )
}
const beamActive = (b) => (time + b.phase) % 3 < 1.55
function platform(b) {
  let { x, y, w, type } = b,
    c = type === 'fall' ? '#ff6eab' : type === 'lift' ? '#ffcc63' : levels[level][4]
  if (b.fall >= 0 && b.fall < 0.68) x += Math.sin(time * 59) * 3
  let h = ['lift', 'fall'].includes(type) ? 24 : 560 - y
  box(x, y, w, h, '#0b0c20')
  box(x, y, w, 6, c)
  box(x, y + 6, w, 4, '#3d3863')
  box(x + 3, y + 11, w - 6, 4, '#22203f')
  for (let j = 9; j < w - 18; j += 27) {
    box(x + j, y + 11, 13, 3, c + '88')
    if (h > 42) box(x + j, y + 26, 18, 5, '#201d40')
  }
  if (h > 55)
    for (let j = 7; j < w - 35; j += 52) {
      box(x + j, y + 44, 42, 126, '#12112b')
      box(x + j + 4, y + 48, 2, 99, '#252040')
    }
  if (type === 'spring')
    for (let j = -1; j <= 1; j++) {
      const a = x + w / 2 + j * 34
      for (const dy of [0, 8])
        poly(
          [
            [a - 12, y - 7 - dy],
            [a, y - 16 - dy],
            [a + 12, y - 7 - dy],
            [a, y - 11 - dy],
          ],
          '#9dff78',
        )
    }
  if (type === 'beam') {
    const a = x + w / 2,
      on = beamActive(b)
    box(a - 17, y - 8, 34, 9, '#ff6297')
    if (on) {
      box(a - 7, y - 92, 14, 90, '#ff316988')
      box(a - 2, y - 92, 4, 90, '#fff')
      glow(a, y - 50, 70, '#ff235a66')
    } else if ((time + b.phase) % 3 > 2.4)
      for (let i = 0; i < 8; i++) box(a - 2, y - 12 - i * 11, 4, 6, '#ffdc68')
  }
  if (type === 'spike')
    for (let i = -2; i <= 2; i++) {
      let a = x + w / 2 + i * 14
      poly(
        [
          [a - 7, y],
          [a, y - 22],
          [a + 7, y],
        ],
        '#ff407d',
      )
      poly(
        [
          [a - 3, y - 12],
          [a, y - 22],
          [a + 3, y - 12],
        ],
        '#fff',
      )
    }
  if (type === 'flag') {
    let ok = checkpoint >= b.j
    box(x + 65, y - 84, 4, 84, '#e4dafa')
    poly(
      [
        [x + 69, y - 84],
        [x + 111, y - 71],
        [x + 69, y - 55],
      ],
      ok ? '#6bffb8' : '#ffb251',
    )
    glow(x + 67, y - 84, 28, ok ? '#3affbd88' : '#ff9f5099')
  }
}
function draw() {
  sky()
  if (state === 'title' || state === 'help' || state === 'select' || state === 'shop') {
    platform({ x: 512, y: 461, w: 470 })
    glow(720, 402, 140, '#5fffea4d')
    cat(720, 460 + Math.sin(clock * 3) * 2, 3.3, 1)
    for (let i = 0; i < 3; i++) shard(826 + i * 40, 380 + Math.sin(clock * 3 + i) * 9 - i * 14)
    return
  }
  g.save()
  g.translate(-Math.round(cam), 0)
  for (let b of blocks) if (b.x < cam + W && b.x + b.w >= cam) platform(b)
  for (let s of stars) if (!s.got && Math.abs(s.x - cam - 480) < 520) shard(s.x, s.y)
  const open = !boss?.hp && (!arena || arena.done)
  if (arena?.active && !arena.done) {
    const a = blocks.at(-1)
    box(a.x, a.y - 300, 6, 300, '#68fff69e')
    for (let i = 0; i < arena.waves.length; i++)
      box(a.x + 315 + i * 43, a.y + 23, 32, 6, i < arena.round ? '#ffdc74' : '#7564b0')
  }
  let { x, y } = portal
  glow(x, y - 46, 87, open ? '#6bffdf77' : '#ff457744')
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = open ? '#68ffdf' : '#ff5087'
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(x, y - 46, 23 + 5 * Math.sin(clock * 4 + i), 45 - i * 5, 0, 0, 7)
    g.stroke()
  }
  if (!arena?.active || open) label(open ? 'ВЫХОД' : 'ЗАКРЫТО', x, y - 104, 13, '#fff', 'center')
  if (!cache.got) {
    const { x, y } = cache
    glow(x, y, 38, '#37cdffac')
    box(x - 14, y - 12, 28, 24, '#132345')
    box(x - 11, y - 9, 22, 18, '#54dfff')
    box(x - 8, y - 6, 16, 12, '#235593')
    label('+3', x, y + 4, 12, 'white', 'center')
  }
  for (const f of foes) if (f.hp && Math.abs(f.x - cam - 480) < 540) drawFoe(f)
  if (boss && boss.hp) {
    if (boss.mark != null)
      for (const dx of [-105, 0, 105]) {
        const a = boss.mark + dx
        box(a - 15, 65, 30, 357, '#ff436437')
        label('!', a, 410, 24, '#fff', 'center')
      }
    let { x, y } = boss
    glow(x, y, 100, '#ff297b99')
    const light = ['#ff609c', '#7bfaff', '#ff9f51'][boss.rank]
    if (boss.rank === 1) {
      for (let i = 0; i < 8; i++) {
        g.save()
        g.translate(x, y)
        g.rotate((i * Math.PI) / 4 + clock * 0.48)
        poly(
          [
            [-12, -35],
            [0, -74],
            [12, -35],
          ],
          '#17447d',
        )
        poly(
          [
            [-7, -40],
            [0, -68],
            [3, -43],
          ],
          light,
        )
        g.restore()
      }
    } else if (boss.rank === 2) {
      for (const d of [-1, 1]) {
        g.save()
        g.translate(x, y)
        g.scale(d, 1)
        for (let j = 0; j < 3; j++) {
          const h = -68 + 34 * j + Math.sin(clock * 4) * 6
          poly(
            [
              [22, -29 + j * 16],
              [91 - j * 10, h],
              [68 - j * 10, h + 28],
              [30, 18 + j * 8],
            ],
            '#2a1134',
          )
          poly(
            [
              [36, -21 + j * 16],
              [84 - j * 10, h + 6],
              [64 - j * 10, h + 20],
            ],
            j === 1 ? '#fe536a' : light,
          )
        }
        g.restore()
      }
    } else
      for (let i = 0; i < 8; i++) {
        let a = (i * Math.PI) / 4 + clock * 1.3
        box(x + Math.cos(a) * 52 - 6, y + Math.sin(a) * 52 - 6, 12, 12, light)
      }
    circle(x, y, 44, '#1b1034')
    circle(x, y, 37, ['#971657', '#177eb4', '#ad481e'][boss.rank])
    circle(x, y, 29, '#291534')
    circle(x, y, boss.cd < 0.38 ? 24 : 17, light)
    circle(x - 4, y - 3, 9, '#fffac1')
  }
  for (let z of shots) {
    let c = z.enemy ? '#ff3877' : gear[z.weapon].color
    glow(z.x, z.y, 18, c + 'a0')
    circle(z.x, z.y, z.enemy ? 8 : 5, c)
    circle(z.x, z.y, 3, '#fff')
  }
  if (!respawn) {
    if (p.inv > 0 && Math.floor(time * 9) % 2) g.globalAlpha = 0.58
    cat(p.x, p.y, 1, p.dir, Math.abs(p.vx) > 50, !p.ground)
    g.globalAlpha = 1
  }
  for (let z of particles) box(z.x, z.y, 4, 4, z.color)
  g.restore()
  if (flash > 0) box(0, 0, W, H, '#ff226622')
  box(16, 14, 316, 46, '#090c26de')
  label(String(level + 1).padStart(2, '0') + '   ' + levels[level][0], 30, 44, 18)
  label('♥'.repeat(p.hp), 314, 45, 23, '#ff779d', 'right')
  box(348, 14, 115, 46, '#090c26de')
  shard(370, 37)
  label(stars.filter((s) => s.got).length + ' / ' + stars.length, 394, 44, 19)
  box(480, 14, 320, 46, '#090c26de')
  label(gear[save.weapon].name, 493, 35, 16, gear[save.weapon].color)
  label('♦ ' + save.wallet, 614, 35, 16, '#ffda74', 'right')
  label(
    p.cool ? 'Рывок ' + p.cool.toFixed(1) : '» Рывок',
    786,
    35,
    16,
    p.cool ? '#afb4d8' : '#70ffeb',
    'right',
  )
  box(493, 45, 292, 5, '#423659')
  box(493, 45, 292 * clamp(p.x / portal.x, 0, 1), 6, levels[level][4])
  if (arena && !arena.done && p.x > blocks.at(-1).x - 290) arenaHud()
  else if (boss?.hp && p.x > boss.base - 725) {
    box(280, 75, 400, 13, '#210d29')
    box(280, 75, (400 * boss.hp) / boss.max, 13, '#fc467f')
    label(guardians[boss.rank].toUpperCase(), 263, 87, 14, '#fff', 'right')
  } else if (noticeTime > 0) {
    let w = Math.max(240, notice.length * 9.7 + 40)
    box(480 - w / 2, 74, w, 35, '#0c0927dc')
    label(notice, 480, 97, 17, '#fff', 'center')
  }
}
let last = performance.now(),
  acc = 0
function frame(now) {
  acc += Math.min(0.075, (now - last) / 1000)
  last = now
  while (acc >= 1 / 120) {
    tick(1 / 120)
    acc -= 1 / 120
  }
  draw()
  requestAnimationFrame(frame)
}
initWallet()
title()
requestAnimationFrame(frame)
