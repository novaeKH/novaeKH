'use strict'
let room
const center = (b) => b.x + b.w / 2
const active = (b) => !b.tint || room.phase === b.tint
const roomCount = () => routes[level].length
function build(i) {
  level = i
  dead = session = checkpoint = 0
  stars = Array.from({ length: roomCount() * 3 }, () => ({ got: false }))
  spawn()
}
function spawn() {
  const [name, map, start, end, task, groups, options = {}] = routes[level][checkpoint]
  time = flash = buffer = respawn = noticeTime = 0
  particles = []
  shots = []
  foes = []
  boss = null
  const nodes = [...task].filter((n) => /\d/.test(n)).map(Number)
  room = {
    name,
    start,
    end,
    task,
    nodes,
    groups: groups ? groups.split('/') : [],
    wave: 0,
    wait: 0,
    phase: 1,
    history: [],
    water: 545,
    seconds: options.limit,
    options,
    carrying: false,
    opened: false,
    elapsed: 0,
  }
  blocks = maps[map].map(([cx, y, w, type = ''], j) => ({
    x: cx - w / 2,
    home: cx - w / 2,
    y,
    base: y,
    w,
    type,
    j,
    phase: j * 2.1,
    fall: -1,
    tint: options.phase && j !== start && j !== end ? 1 + (j % 2) : 0,
  }))
  const b = blocks[start]
  p = {
    x: b.w > 800 ? 90 : center(b),
    y: b.y,
    vx: 0,
    vy: 0,
    dir: center(b) > 540 ? -1 : 1,
    ground: b,
    jumps: 0,
    coyote: 0.1,
    hp: maxHP(),
    inv: 1.15,
    cd: 0,
    dash: 0,
    cool: 0,
  }
  portal = { x: center(blocks[end]), y: blocks[end].y }
  if (task === 'boss') {
    const rank = Math.floor(level / 5)
    boss = { rank, base: 680, x: 680, y: 250, max: 24 + rank * 4, hp: 24 + rank * 4, cd: 1.6, cycle: 0 }
  }
  const ledges = blocks.filter((b) => b.j !== start && b.j !== end)
  room.stars = stars.slice(checkpoint * 3, checkpoint * 3 + 3)
  room.stars.forEach((s, j) => {
    const b = ledges[j % ledges.length]
    Object.assign(s, { b, offset: ledges.length === 2 && j === 2 ? 60 : 0, x: center(b), y: b.y - 81 })
  })
  const perch = ledges.at(-1)
  cache = {
    x: center(perch),
    y: Math.max(121, perch.base - 145),
    got: checkpoint !== 1 || !!save.caches[level],
  }
  if (room.groups.length) nextWave()
}
function nextWave() {
  for (const code of room.groups[room.wave++].split(' ')) {
    const b = blocks[Number(code[0])]
    const f = enemy({ ...b, type: species[code[1]] })
    if (b.w > 800) f.x = p.x < 480 ? 805 : 155
    f.home = b
    foes.push(f)
    burst(f.x, f.y, '#feabff')
  }
  tone(280, 0.2)
}
function savePoint() {
  save.current = { level, checkpoint, version: 3, got: stars.map((s) => s.got), dead, session }
  persist()
}
function start(i, continued = false) {
  const old = save.current
  build(i)
  if (continued && old?.level === i) {
    checkpoint =
      old.version === 3
        ? clamp(old.checkpoint, 0, roomCount() - 1)
        : Math.floor(((old.checkpoint || 0) * roomCount()) / legacy[i])
    stars.forEach((s, j) => (s.got = !!old.got?.[j]))
    dead = old.dead || 0
    session = old.session || 0
    spawn()
  }
  resume()
  savePoint()
}
function advance() {
  if (checkpoint === roomCount() - 1) return finish()
  checkpoint++
  clearKeys()
  spawn()
  savePoint()
  tone(880, 0.25, 'triangle')
}
function objective() {
  const { task, nodes, options, wave, groups } = room
  if (room.opened) return room.carrying ? 'Дождись котёнка у портала' : 'Портал открыт'
  if (task === 'boss') return guardians[boss.rank]
  if (task === '-')
    return 'Волна ' + wave + '/' + groups.length + '  ·  осталось ' + foes.filter((f) => f.hp).length
  if (task[0] === '!')
    return room.carrying ? 'Дождись котёнка у портала' : 'Забери котёнка и отведи к выходу'
  const goal =
    task[0] === '+'
      ? 'Зажги все маяки'
      : task[0] === '*'
        ? 'Спасайся от прилива'
        : 'Наступи на маяки по порядку'
  return goal + '  ·  ' + nodes.filter((n) => n < 0).length + '/' + nodes.length
}
function lesson() {
  const o = room.options
  if (o.phase) return 'Рывок меняет цвет платформ'
  if (o.wall) return 'Сквозь барьер — рывком (Shift / »)'
  if (o.gravity) return 'Лунная гравитация'
  if (o.ice) return 'На льду тормози заранее'
  if (boss?.hp && boss.awakened) {
    if (!boss.rank && bossShielded(boss)) return 'Сними щит — включи оба маяка по порядку'
    if (boss.rank === 1) return 'Щит блокирует урон снизу — прыгай выше синей линии'
    if (boss.rank === 2 && bossShielded(boss)) return 'Сними щит — уничтожь тень и осу'
  }
  if (room.task === 'boss' && boss?.hp)
    return ['Ядро выпускает кольца', 'Волна! Уходи на верхний ярус', 'Следи за метками и сменой сторон'][
      boss.rank
    ]
  const kinds = foes.filter((f) => f.hp).map((f) => f.b.type)
  if (kinds.includes('medic')) return 'Зелёный дрон лечит союзников'
  if (kinds.includes('shield')) return 'Бей щитоносца со спины или прыгни на него'
  if (kinds.includes('echo')) return 'Тень повторяет твой путь'
  if (kinds.includes('stalker')) return 'Уходи с пунктирной линии'
  if (kinds.includes('piper')) return 'Кольцо растёт — рывок сквозь него'
  if (room.task === '-') return 'Зажми X / ◎ и поворачивайся к врагам'
  if (!level && !checkpoint) return 'Пробел / ↑ дважды — двойной прыжок'
  if (room.task.startsWith('!')) return 'Веди котёнка за собой'
  return ''
}
function updateRoom(dt) {
  const { options: o, nodes, task } = room
  const b = blocks[room.end]
  portal.x = center(b)
  portal.y = b.y
  if (o.wall && !p.dash && Math.abs(p.x - o.wall) < 16) {
    p.x = o.wall + (p.x < o.wall ? -16 : 16)
    p.vx = 0
  }
  if (o.saw) {
    room.sawY = 300 + Math.sin(time * 2.35) * 143
    if (Math.hypot(p.x - o.saw, p.y - 20 - room.sawY) < 39) hurt()
  }
  if (!room.elapsed && (keys.size || p.ground !== blocks[room.start])) room.elapsed = dt
  if (room.elapsed) {
    room.elapsed += dt
    if (o.rise) {
      room.water = Math.max(236, 545 - o.rise * room.elapsed)
      if (p.y > room.water + 6) {
        die()
        return
      }
    }
    if (o.limit) {
      room.seconds = o.limit - room.elapsed
      if (room.seconds <= 0) {
        die()
        return
      }
    }
  }
  const history = room.history
  history.push({ x: p.x, y: p.y })
  if (history.length > 181) history.shift()
  if (task === '-' && !foes.some((f) => f.hp) && room.wave < room.groups.length) {
    if (!room.wait) room.wait = 1.1
    room.wait -= dt
    if (room.wait <= 0) {
      room.wait = 0
      nextWave()
    }
  }
  const index = nodes.indexOf(p.ground?.j)
  if (
    index >= 0 &&
    (task[0] === '+' || index === nodes.findIndex((n) => n >= 0)) &&
    Math.abs(p.x - center(p.ground)) < 38
  ) {
    nodes[index] = -1
    if (task[0] === '!') room.carrying = true
    tone(520 + index * 134, 0.2, 'triangle', 0.12)
    burst(p.x, p.y - 18, '#ffe88a', 16)
  }
  if (room.carrying) room.kitten = history[Math.max(0, history.length - 66)]
  const unlocked =
    nodes.every((n) => n < 0) &&
    !boss?.hp &&
    (task !== '-' || (room.wave === room.groups.length && !foes.some((f) => f.hp)))
  if (unlocked && !room.opened) {
    room.opened = true
    tone(885, 0.28)
    burst(portal.x, portal.y - 42, '#6effe8', 28)
  }
  if (
    room.opened &&
    p.ground === b &&
    Math.abs(p.x - portal.x) < 44 &&
    (!room.kitten || Math.hypot(room.kitten.x - portal.x, room.kitten.y - portal.y) < 65)
  )
    advance()
}
function drawDevices() {
  const { options: o, nodes, task } = room
  if (boss?.hp && boss.awakened && boss.rank === 1) {
    box(0, 355, 960, 185, '#269bff24')
    for (let i = 0; i < 960; i += 18) box(i, 355, 10, 3, '#9edfff')
  }
  if (o.wall) {
    box(o.wall - 9, 102, 18, 438, '#c36dff55')
    for (let i = 0; i < 12; i++) {
      const y = 108 + ((i * 37 + clock * 70) % 420)
      box(o.wall - 2, y, 4, 24, '#f3bfff')
    }
    box(o.wall - 17, 274, 34, 30, '#311742')
    label('»', o.wall, 297, 26, '#fff', 'center')
  }
  if (o.saw) {
    const y = room.sawY ?? 300
    box(o.saw - 1, 150, 2, 300, '#ff729964')
    g.save()
    g.translate(o.saw, y)
    g.rotate(clock * 4)
    for (let i = 0; i < 10; i++) {
      g.rotate(Math.PI / 5)
      poly(
        [
          [0, -27],
          [10, -14],
          [-5, -15],
        ],
        '#ff8586',
      )
    }
    circle(0, 0, 17, '#471837')
    circle(0, 0, 10, '#ff4164')
    circle(0, 0, 5, '#fff')
    g.restore()
  }
  for (const [i, n] of nodes.entries()) {
    if (n < 0) continue
    const b = blocks[n],
      x = center(b),
      y = b.y
    const lit = i === nodes.findIndex((n) => n >= 0) || task[0] === '+'
    const color = lit ? '#ffe987' : '#a29bbb'
    if (task[0] === '!') {
      glow(x, y - 22, 54, '#ffcb6099')
      cat(x, y, 0.68, -1)
      label('♥', x, y - 42, 18, '#ff92af', 'center')
      continue
    }
    glow(x, y - 29, 52, lit ? '#ffc95977' : '#645dd644')
    box(x - 31, y - 6, 62, 6, color)
    box(x - 2, y - 31, 4, 25, color)
    const h = y - 35 + (lit ? Math.sin(clock * 4) * 3 : 0)
    circle(x, h, 20, '#10132c')
    circle(x, h, 17, color)
    circle(x, h, 14, '#18102c')
    label(task[0] === '+' ? '✦' : String(i + 1), x, h + 7, 20, color, 'center')
  }
  if (room.kitten) cat(room.kitten.x, room.kitten.y, 0.62, p.dir)
  if (o.rise) {
    box(0, room.water, 960, 550 - room.water, '#167aa5dd')
    for (let j = 0; j < 96; j++)
      box(j * 10, room.water + 4 * Math.sin(clock * 5 + j * 0.3), 11, 6, '#74fff7')
  }
}
function roomHud() {
  const o = room.options
  box(14, 10, 932, 50, '#080b23ed')
  label(String(level + 1).padStart(2, '0') + '   ' + room.name, 28, 32, 17)
  label('КОМНАТА  ' + (checkpoint + 1) + ' / ' + roomCount(), 28, 50, 12, levels[level][4])
  label('♥'.repeat(p.hp), 254, 42, 23, '#ff84a4')
  label('♦ ' + save.wallet, 367, 41, 17, '#ffdc79')
  label(gear[save.weapon].name, 457, 41, 17, gear[save.weapon].color)
  label(p.cool ? 'Рывок ' + p.cool.toFixed(1) : '» Рывок', 558, 41, 16, p.cool ? '#abadd3' : '#71fff0')
  label('Сбор  ' + stars.filter((s) => s.got).length + '/' + stars.length, 694, 41, 16)
  if (o.limit)
    label(room.seconds.toFixed(1) + ' с', 850, 41, 19, room.seconds < 4 ? '#ff697e' : '#fff', 'center')
  const text = objective(),
    tip = noticeTime > 0 ? notice : lesson()
  box(14, 64, 932, 33, '#080b23e6')
  label(text, 27, 86, 16, room.opened ? '#64ffcd' : '#ffdf92')
  if (boss?.hp) {
    box(146, 75, 210, 10, '#532445')
    box(146, 75, (210 * boss.hp) / boss.max, 10, '#ff668d')
  }
  label(tip, 929, 86, 15, '#f4ebff', 'right')
}

// Keep backgrounds dim behind the playable layer. Each district has a landmark.
function backdrop() {
  const mode = level % 5,
    accent = levels[level][4]
  if (room.options.gravity) {
    box(0, 98, 960, 442, '#090720ed')
    for (let i = 0; i < 160; i++)
      box(seed(i) * 960, 100 + seed(i + 78) * 440, 1 + (i % 3), 1 + (i % 3), '#d2cfffa8')
    for (let i = 0; i < 3; i++) {
      const x = [168, 698, 433][i],
        y = [280, 226, 496][i],
        r = [56, 108, 63][i]
      glow(x, y, r * 1.65, '#9083ff77')
      circle(x, y, r, ['#384082', '#8a4b92', '#235d84'][i])
      circle(x - r * 0.16, y + r * 0.08, r * 0.89, '#251e54')
      g.save()
      g.translate(x, y)
      g.rotate(-0.48)
      g.beginPath()
      g.ellipse(0, 0, r * 1.56, r * 0.28, 0, 0, 7)
      g.lineWidth = 5
      g.strokeStyle = '#e795ff99'
      g.stroke()
      g.restore()
    }
  } else if (mode === 1 || room.options.rise) {
    box(0, 97, 960, 445, '#032036cb')
    for (let i = 0; i < 6; i++) {
      const a = 180 * i + Math.sin(clock * 0.6 + i) * 35
      poly(
        [
          [a, 97],
          [a + 60, 97],
          [a - 95, 540],
          [a - 230, 540],
        ],
        '#6dfff51a',
      )
    }
    for (let j = 0; j < 5; j++) {
      const x = j * 245 - 36
      box(x, 101, 32, 450, '#091632')
      box(x + 24, 101, 4, 446, '#38718c')
      for (let i = 0; i < 5; i++) box(x + 4, 140 + 84 * i, 18, 5, '#56f1ef')
    }
    for (let i = 0; i < 44; i++)
      circle(
        seed(i) * 960,
        540 - ((clock * 28 + seed(i + 7) * 440) % 458),
        2 + seed(i + 2) * 5,
        '#aaffff59',
      )
  } else if (mode === 2) {
    box(0, 97, 960, 445, '#230a27cf')

    for (let j = 0; j < 3; j++) {
      g.save()
      g.translate([165, 748, 469][j], [350, 234, 474][j])
      g.rotate(clock * 0.22 * (j % 2 ? 1 : -1))
      const r = [112, 155, 89][j]
      {
        circle(0, 0, r, '#1c123a')
        for (let i = 0; i < 16; i++) {
          g.rotate(Math.PI / 8)
          box(-13, r - 10, 26, 26, '#1c123a')
          box(-7, r - 26, 14, 4, '#f77794')
        }
        circle(0, 0, r - 33, '#3f224d')
        circle(0, 0, r - 39, '#140f31')
      }
      g.restore()
    }
  } else if (mode === 3) {
    for (let j = 0; j < 6; j++) {
      const x = j * 180 - 30,
        h = 120 + seed(j + level) * 220
      box(x, h, 80, 540 - h, '#100e27')
      box(x + 4, h, 2, 540 - h, accent)
      for (let i = 0; i < 8; i++) box(x + 12, h + 12 + i * 23, 50, 6, '#622666')
    }
    for (let i = 0; i < 65; i++)
      box(seed(i) * 960, 100 + ((seed(i + 2) * 500 + clock * 320) % 455), 1, 19, '#a9f8ff66')
  } else if (mode === 4) {
    box(0, 95, 960, 445, '#09081ebf')
    g.save()
    g.translate(480, 314)
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.sin(clock * 0.38 + i) * 2)
      g.lineWidth = 6
      g.strokeStyle = accent + '77'
      for (let j = 0; j < 8; j++) {
        g.rotate(Math.PI / 4)
        g.beginPath()
        g.arc(0, 0, 98 + i * 43, 0, 0.57)
        g.stroke()
      }
    }
    g.restore()
  }
  box(0, 95, 960, 445, '#09082260')
  if (room.options.ice)
    for (let i = 0; i < 95; i++)
      box(seed(i) * 960, 100 + ((seed(i + 12) * 445 + clock * 55) % 445), 3, 3, '#ccffff94')
}
