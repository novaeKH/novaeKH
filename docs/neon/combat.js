'use strict'
const health = { bot: 2, gun: 3, bat: 2, wasp: 3, ram: 4, hopper: 3 }
function enemy(b) {
  const { x, w, y, type } = b
  const f = { b, x: x + w * 0.64, y: y - 18, dir: -1, cd: 1.2, hp: health[type], slow: 0, phase: 0 }
  if (type === 'bat' || type === 'wasp') f.y -= 76
  return f
}
function moveFoe(f, dt, old) {
  const { b } = f,
    k = b.type
  f.slow = Math.max(0, f.slow - dt)
  if (f.slow) dt *= 0.38
  f.phase += dt
  const dx = p.x - f.x,
    near = Math.abs(dx) < 425
  if (k === 'bat' || k === 'wasp') {
    f.x = b.x + b.w / 2 + Math.sin(f.phase * 1.8) * (b.w * 0.5 + 36)
    f.y = b.y - 102 + Math.sin(f.phase * 3.6) * 37
    if (k === 'bat' && near) {
      if ((f.cd -= dt) < 0) f.cd = 2.6
      f.y += Math.max(0, 1 - Math.abs(f.cd - 0.55) * 2) * 74
    }
  } else if (k === 'ram') {
    if (near) f.cd -= dt
    if (f.cd > 0) f.dir = Math.sign(dx) || 1
    else {
      f.x = clamp(f.x + f.dir * 470 * dt, b.x + 16, b.x + b.w - 16)
      if (f.cd < -0.5) f.cd = 1.25
    }
  } else if (k === 'bot' || k === 'hopper') {
    f.x += f.dir * dt * (k === 'hopper' ? 124 : 82)
    if (f.x < b.x + 22) f.dir = 1
    if (f.x > b.x + b.w - 22) f.dir = -1
    if (k === 'hopper') f.y = b.y - 18 - 116 * Math.max(0, Math.sin(f.phase * 3.8))
  }
  if ((k === 'gun' || k === 'wasp') && near && (f.cd -= dt) <= 0) {
    f.cd = k === 'gun' ? 1.8 : 2.35
    const a = Math.atan2(p.y - 18 - f.y, p.x - f.x)
    shoot(f.x, f.y, 225 * Math.cos(a), 225 * Math.sin(a), true)
  }
  if (Math.abs(p.x - f.x) < 28 && Math.abs(p.y - 19 - f.y) < 28 && !p.dash) {
    if (p.vy > 0 && old <= f.y - 3) {
      p.vy = -435
      p.ground = null
      f.hp = 0
      p.jumps = 1
      burst(f.x, f.y, '#ff7d92')
    } else hurt()
  }
}
function fire() {
  const src = p.y - 23
  const target = [...foes, boss]
    .filter(
      (f) =>
        f &&
        f.hp > 0 &&
        (f.x - p.x) * p.dir > 0 &&
        Math.abs(f.x - p.x) < 530 &&
        Math.abs(f.y - src) < 260,
    )
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
  const angle = target ? Math.atan2(target.y - src, target.x - p.x) : p.dir > 0 ? 0 : Math.PI
  const prism = save.weapon === 'prism'
  for (const offset of prism ? [-0.22, 0, 0.22] : [0]) {
    const a = angle + offset
    shoot(p.x + 11 * p.dir, src, Math.cos(a) * 720, Math.sin(a) * 720, false)
  }
  p.cd = prism ? 0.38 : save.weapon === 'frost' ? 0.22 : 0.195
  tone(prism ? 620 : save.weapon === 'frost' ? 840 : 490, 0.07, 'sawtooth', 0.015)
}
function moveBoss(f, dt) {
  const angry = f.hp <= f.max / 2
  f.x = f.base + Math.sin(time * 1.24) * (72 + f.rank * 35)
  f.y = 294 + Math.sin(time * 2.25) * 78
  if (p.x <= f.base - 725) return
  f.cd -= dt
  if (f.rank === 2 && f.cycle % 2 === 1 && f.cd < 0.78 && f.mark == null) f.mark = p.x
  if (f.cd <= 0) {
    f.cycle++
    f.cd = angry ? 1.24 : 1.75
    if (f.mark != null) {
      for (const dx of [-105, 0, 105]) shoot(f.mark + dx, 65, 0, 425, true)
      f.mark = null
    } else if (f.rank === 1 && f.cycle % 2 === 0) {
      for (const dir of [-1, 1]) {
        shoot(f.x, 404, dir * 310, 0, true)
        if (angry) shoot(f.x, 380, dir * 310, 0, true)
      }
    } else {
      const a = Math.atan2(p.y - 20 - f.y, p.x - f.x)
      const pattern =
        f.rank === 2 ? [-0.45, -0.15, 0.15, 0.45] : f.cycle % 2 && !f.rank ? [0] : [-0.32, 0, 0.32]
      for (const o of pattern) shoot(f.x, f.y, 240 * Math.cos(a + o), 240 * Math.sin(a + o), true)
    }
    tone(155, 0.15, 'triangle')
  }
  if (Math.hypot(f.x - p.x, f.y - p.y + 18) < 56) hurt()
}
function drawFoe(f) {
  const { x, y, b } = f,
    k = b.type
  const wing = k === 'bat' || k === 'wasp'
  const warning = f.cd < 0.48 && f.cd > 0 && ['ram', 'wasp', 'gun', 'bat'].includes(k)
  const c = f.slow
    ? '#80daff'
    : warning
      ? '#fff08c'
      : { bat: '#d784ff', wasp: '#ffae4e', ram: '#ff663b', hopper: '#a9f85d' }[k] || '#ff488c'
  glow(x, y, 36, c + '55')
  if (wing)
    for (const d of [-1, 1]) {
      const flap = Math.sin(f.phase * 15) * 10
      poly(
        [
          [x + d * 10, y - 6],
          [x + d * 35, y - 19 + flap],
          [x + d * 28, y + 4 + flap],
          [x + d * 12, y + 8],
        ],
        '#251539',
      )
      box(x + d * 26 - 5, y - 13 + flap, 10, 6, c)
    }
  if (k === 'hopper')
    for (const d of [-1, 1]) {
      box(x + 10 * d - 3, y - 24, 6, 16, c)
      box(x + 17 * d - 5, y + 6, 10, 10, c)
    }
  if (k === 'ram') {
    poly(
      [
        [x + f.dir * 12, y - 7],
        [x + f.dir * 31, y - 21],
        [x + f.dir * 16, y + 6],
      ],
      c,
    )
    if (warning)
      box(
        Math.min(x, f.dir > 0 ? b.x + b.w : b.x),
        y + 14,
        Math.abs((f.dir > 0 ? b.x + b.w : b.x) - x),
        3,
        '#ff9434',
      )
  }
  box(x - 17, y - 10, 34, 24, '#260f38')
  box(x - 13, y - 14, 26, 6, c)
  box(x - 12, y - 5, 24, 9, c)
  box(x - 5, y - 3, 10, 5, '#fff')
  for (const d of [-1, 1]) box(x + 11 * d - 4, y + 13, 8, 5, c)
  if (k === 'gun') {
    box(x - 23, y - 7, 10, 12, '#ffb56f')
    box(x - 3, y - 23, 6, 10, c)
  }
  if (warning) label('!', x, y - 24, 21, '#fff590', 'center')
  if (f.hp < health[k]) box(x - 15, y + 22, (30 * f.hp) / health[k], 3, c)
}

function updateArena(dt) {
  if (!arena || arena.done) return
  const b = blocks.at(-1)
  if (!arena.active) {
    if (p.ground !== b || p.x < b.x + 54) return
    arena.active = true
    checkpoint = b.j
    p.hp = maxHP()
    savePoint()
  }
  p.x = clamp(p.x, b.x + 18, b.x + b.w - 18)
  if (foes.some((f) => f.wave && f.hp)) return
  if (arena.round === arena.waves.length) {
    arena.done = true
    shots = shots.filter((s) => !s.enemy)
    notify('Передатчик защищён · портал открыт')
    tone(960, 0.4)
    return
  }
  if ((arena.wait -= dt) > 0) return
  const wave = arena.waves[arena.round++]
  for (const [index, type] of wave.entries()) {
    const f = enemy({ ...b, type })
    f.wave = true
    f.x = b.x + [b.w - 42, 43, b.w / 2][index]
    if (Math.abs(f.x - p.x) < 115) f.x = b.x + (p.x < b.x + b.w / 2 ? b.w - 85 : 85)
    f.dir = Math.sign(p.x - f.x) || 1
    if (type === 'bat' || type === 'wasp') {
      // Aerial enemies patrol separate halves of the roof.
      f.b.w = b.w * 0.45
      if (!index) f.b.x += b.w * 0.55
      f.phase = (index * Math.PI) / 1.8
    }
    foes.push(f)
    burst(f.x, f.y, '#e894ff')
  }
  arena.wait = 1.25
  tone(260, 0.25)
}
function arenaHud() {
  const b = blocks.at(-1)
  if (!arena || arena.done || p.x < b.x - 290) return
  const left = foes.filter((f) => f.wave && f.hp)
  const title = !arena.active
    ? 'Защити передатчик'
    : left.length
      ? 'Волна ' + arena.round + ' / ' + arena.waves.length + '   ·   Врагов ' + left.length
      : 'Новая волна через ' + Math.ceil(arena.wait)
  box(310, 73, 340, 36, '#100c2deb')
  label(title, 480, 97, 17, '#ffe389', 'center')
}
