'use strict'
const health = {
  shield: 5,
  medic: 4,
  stalker: 4,
  piper: 5,
  echo: 4,
  bot: 3,
  gun: 3,
  bat: 2,
  wasp: 4,
  ram: 4,
  hopper: 3,
}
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
  if (f.home) {
    f.b.x = f.home.x
    f.b.y = f.home.y
    if (['shield', 'ram', 'bot', 'piper'].includes(k)) f.y = f.home.y - 18
  }
  special(f, dt)
  const dx = p.x - f.x,
    near = Math.abs(dx) < 710
  if (k === 'bat' || k === 'wasp') {
    f.x = b.x + b.w / 2 + Math.sin(f.phase * 1.8) * (b.w * 0.5 + 36)
    f.y = Math.max(126, b.y - 102 + Math.sin(f.phase * 3.6) * 37)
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
    if (k === 'hopper') f.y = Math.max(123, b.y - 18 - 116 * Math.max(0, Math.sin(f.phase * 3.8)))
  }
  if ((k === 'gun' || k === 'wasp') && near && (f.cd -= dt) <= 0) {
    f.cd = 1.72
    const a = Math.atan2(p.y - 18 - f.y, p.x - f.x)
    shoot(f.x, f.y, 277 * Math.cos(a), 277 * Math.sin(a), true)
  }
  if (Math.abs(p.x - f.x) < 28 && Math.abs(p.y - 19 - f.y) < 28 && !p.dash) {
    if (p.vy > 0 && old <= f.y - 3 && k !== 'echo') {
      p.vy = -435
      p.ground = null
      f.hp = Math.max(0, f.hp - 4)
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
        !(f === boss && bossShielded(f)) &&
        (f.x - p.x) * p.dir > 0 &&
        Math.abs(f.x - p.x) < 415 &&
        Math.abs(f.y - src) < 185,
    )
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
  const angle = target ? Math.atan2(target.y - src, target.x - p.x) : p.dir > 0 ? 0 : Math.PI
  const prism = save.weapon === 'prism'
  for (const offset of prism ? [-0.22, 0, 0.22] : [0]) {
    const a = angle + offset
    shoot(p.x + 11 * p.dir, src, Math.cos(a) * 720, Math.sin(a) * 720, false)
  }
  p.cd = prism ? (target === boss && boss ? 0.32 : 0.46) : save.weapon === 'frost' ? 0.22 : 0.235
  tone(prism ? 620 : save.weapon === 'frost' ? 840 : 490, 0.07, 'sawtooth', 0.015)
}
function bossShielded(f) {
  if (!f?.awakened) return false
  if (!f.rank) return room.nodes.some((n) => n >= 0)
  if (f.rank === 1) return p.y > 355
  return foes.some((a) => a.hp)
}
function hitBoss(f) {
  if (bossShielded(f) || f.recover > 0) {
    burst(f.x, f.y, '#85dfff', 2)
    return false
  }
  // One hit per burst on the outer shell. Spread still helps against moving targets.
  f.recover = 0.095
  if (f.hp === f.max / 2 + 1) {
    f.awakened = true
    f.cd = 1.7
    shots.forEach((s) => {
      if (s.enemy) s.life = 0
    })
    burst(f.x, f.y, '#83faff', 40)
    tone(180, 0.44, 'triangle', 0.1)
    if (f.rank === 0) room.nodes = [1, 3]
    if (f.rank === 2) {
      room.groups = ['1e 3w']
      nextWave()
    }
  }
  return true
}
function moveBoss(f, dt) {
  f.recover = Math.max(0, (f.recover || 0) - dt)

  const angry = f.hp <= f.max / 2
  f.x =
    f.rank === 2
      ? 480 + Math.cos(time * 0.84) * 323
      : f.base + Math.sin(time * 1.24) * (72 + f.rank * 35)
  f.y = 294 + Math.sin(time * 2.25) * 78

  f.cd -= dt
  if (f.rank === 2 && f.cycle % 2 === 1 && f.cd < 0.78 && f.mark == null) f.mark = p.x
  if (f.cd <= 0) {
    f.cycle++
    f.cd = bossShielded(f) ? 2.05 : angry ? 1.24 : 1.64
    if (!f.rank && f.cycle % 3 === 0) {
      for (let j = 0; j < 12; j++) {
        const a = time + (j * Math.PI) / 6
        shoot(f.x, f.y, 207 * Math.cos(a), 207 * Math.sin(a), true)
      }
    } else if (f.mark != null) {
      for (const dx of [-105, 0, 105]) shoot(f.mark + dx, 65, 0, 425, true)
      f.mark = null
    } else if (f.rank === 1 && f.cycle % 2 === 0) {
      for (const dir of [-1, 1]) {
        shoot(f.x, 439, dir * 310, 0, true)
        if (angry) shoot(f.x, 395, dir * 310, 0, true)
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
  if (['medic', 'stalker', 'piper', 'shield', 'echo'].includes(k)) return drawSpecial(f)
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

function special(f, dt) {
  const k = f.b.type
  if (k === 'shield') {
    f.guard = 2.4 - (f.phase % 3.4)
    if (f.guard > 0) f.dir = Math.sign(p.x - f.x) || 1
    f.x = clamp(f.x + f.dir * dt * (f.guard > 0 ? 60 : 145), f.b.x + 20, f.b.x + f.b.w - 20)
  } else if (k === 'stalker') {
    f.cd -= dt
    if (f.cd <= 0.6 && !f.aim) f.aim = { x: p.x, y: p.y - 24 }
    if (f.cd <= 0) {
      const d = Math.hypot(f.aim.x - f.x, f.aim.y - f.y) || 1
      const step = Math.min(1, (dt * 680) / d)
      f.x += (f.aim.x - f.x) * step
      f.y += (f.aim.y - f.y) * step
      if (d < 8 || f.cd < -1.5) {
        f.cd = 1.75
        f.aim = null
      }
    } else if (!f.aim) {
      f.x += (center(f.b) - f.x) * dt * 1.4
      f.y += (Math.max(128, f.b.y - 74) - f.y) * dt * 2
    }
  } else if (k === 'medic') {
    f.x = center(f.b) + Math.cos(f.phase * 2) * 68
    f.y = Math.max(130, f.b.y - 96 + Math.sin(f.phase * 4) * 27)
    f.link = foes.find((a) => a !== f && a.hp > 0 && a.hp < health[a.b.type])
    if ((f.cd -= dt) <= 0) {
      f.cd = 1.05
      if (f.link) {
        f.link.hp++
        burst(f.link.x, f.link.y, '#91ffad', 6)
      }
    }
  } else if (k === 'echo') {
    const past = room.history[0]
    if (past && room.history.length >= 180) {
      f.x = past.x
      f.y = past.y - 22
    }
  } else if (k === 'piper') {
    if ((f.cd -= dt) <= 0) {
      f.cd = 3.2
      f.pulse = 1
    }
    if (f.pulse) {
      f.pulse += dt * 182
      if (Math.abs(Math.hypot(f.x - p.x, f.y - p.y + 20) - f.pulse) < 13) hurt()
      if (f.pulse > 465) f.pulse = 0
    }
  }
}
function drawSpecial(f) {
  const { x, y, b } = f,
    k = b.type
  const c = f.slow
    ? '#91faff'
    : { shield: '#7acaff', echo: '#ed83ff', medic: '#88ffab', piper: '#ffab52', stalker: '#ff668f' }[k]
  const ink = '#160e32'
  glow(x, y, 43, c + '88')
  if (k === 'echo') {
    g.save()
    g.globalAlpha = 0.8
    g.translate(x, y + 21)
    g.scale(-p.dir, 1)
    box(-15, -31, 30, 17, ink)
    box(-11, -15, 20, 14, ink)
    for (const i of [-1, 1]) {
      box(i * 11 - 3, -40, 6, 11, c)
      box(i * 6 - 3, -27, 6, 5, c)
    }
    box(-26, -12, 19, 5, c)
    box(-30, -20, 5, 12, c)
    g.restore()
  }
  if (k === 'stalker') {
    if (f.aim) {
      g.save()
      g.setLineDash([6, 6])
      g.strokeStyle = c
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(f.aim.x, f.aim.y)
      g.stroke()
      g.restore()
    }
    g.save()
    g.translate(x, y)
    g.rotate(f.aim ? Math.atan2(f.aim.y - y, f.aim.x - x) : clock * 1.5)
    poly(
      [
        [-21, -21],
        [29, 0],
        [-21, 21],
        [-13, 0],
      ],
      ink,
    )
    poly(
      [
        [-16, -15],
        [21, 0],
        [-16, 15],
        [0, 0],
      ],
      c,
    )
    circle(6, 0, 4, '#fff')
    g.restore()
  }
  if (k === 'shield') {
    box(x - 18, y - 22, 36, 40, ink)
    box(x - 14, y - 18, 28, 6, c)
    box(x - 9, y - 8, 18, 5, '#ff915c')
    for (const d of [-1, 1]) box(x + 11 * d - 6, y + 8, 12, 10, c)
    if (f.guard > 0) {
      box(x + f.dir * 23 - 4, y - 31, 8, 50, c)
      box(x + f.dir * 23 - 2, y - 26, 4, 40, '#fff')
    }
  }
  if (k === 'medic') {
    if (f.link?.hp) {
      g.strokeStyle = '#95ffaeaa'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(f.link.x, f.link.y)
      g.stroke()
    }
    circle(x, y, 20, ink)
    box(x - 13, y - 4, 26, 8, c)
    box(x - 4, y - 13, 8, 26, c)
    for (const i of [-1, 1]) box(x + 22 * i - 7, y - 11 + Math.sin(clock * 16) * 6, 14, 6, c)
  }
  if (k === 'piper') {
    if (f.pulse) {
      g.strokeStyle = '#ff934a'
      g.lineWidth = 5
      g.beginPath()
      g.arc(x, y, f.pulse, 0, Math.PI * 2)
      g.stroke()
    }
    circle(x, y, 20, ink)
    circle(x, y, 16, c)
    circle(x, y, 12, ink)
    circle(x, y, 5 + 4 * Math.sin(clock * 7), c)
  }
  box(x - 17, y + 24, 34, 4, ink)
  box(x - 17, y + 24, (34 * f.hp) / health[k], 3, c)
}
