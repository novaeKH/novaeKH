// Run with node tests/neon.cjs. Exercise the actual fixed-step simulation without a display.
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict')
const element = {
  dataset: {},
  getContext() {
    return {}
  },
  replaceChildren() {},
  append() {},
  blur() {},
}
let data = JSON.stringify({
  best: { 0: 4, 4: 2 },
  open: 4,
  current: { level: 1, checkpoint: 4, got: [true, true, false] },
})
const context = vm.createContext({
  assert,
  console,
  performance,
  requestAnimationFrame() {},
  addEventListener() {},
  document: {
    querySelector: () => element,
    querySelectorAll: () => [],
    createElement: () => ({ ...element }),
    addEventListener() {},
  },
  localStorage: { getItem: () => data, setItem: (_, v) => (data = v) },
})
for (const name of ['campaign', 'economy', 'combat', 'rooms', 'game'])
  vm.runInContext(fs.readFileSync(__dirname + '/../docs/neon/' + name + '.js', 'utf8'), context, {
    filename: name,
  })
vm.runInContext(`(${checks})()`, context)
function checks() {
  assert.equal(save.wallet, 8)
  assert.equal(save.open, 5)
  start(1, true)
  assert.equal(checkpoint, 1)
  assert.equal(stars.filter((s) => s.got).length, 2)
  collect()
  assert.equal(save.wallet, 8)
  buy('prism')
  assert.equal(save.wallet, 8)
  buy('frost')
  buy('frost')
  assert.equal(save.wallet, 2)
  assert.equal(JSON.parse(localStorage.getItem(storeKey)).weapon, 'frost')
  save = {}
  initWallet()
  const dt = 1 / 120
  const tap = (k) => {
    press(k)
    keys.delete(k)
  }
  const step = (n) => {
    for (let j = 0; j < n; j++) tick(dt)
  }
  const load = (i, j) => {
    start(i)
    checkpoint = j
    spawn()
    savePoint()
  }
  let passed = 0,
    total = 0
  for (let i = 0; i < levels.length; i++) {
    for (let j = 0; j < routes[i].length; j++) {
      load(i, j)
      total++
      const startRoom = room
      assert.equal(new Set(room.nodes).size, room.nodes.length)
      assert.ok(room.nodes.every((n) => blocks[n]))
      assert.ok(foes.every((f) => f.hp && Number.isFinite(f.x)))
      // Try the old strategy, with automatic fire and a repeated double jump.
      press('right')
      press('fire')
      let at = 0
      for (let t = 0; t < 120 * 12 && state === 'play' && checkpoint === j; t++) {
        if (p.ground && !respawn) {
          tap('jump')
          at = t
        }
        if (t - at === 38) tap('jump')
        tick(dt)
      }
      if (checkpoint !== j || state === 'won') passed++
      assert.ok(Number.isFinite(p.x + p.y))
      load(i, j)
      // Directly testing the lock is separate from trying to traverse the map.
      p.ground = blocks[room.end]
      p.x = portal.x
      p.y = portal.y
      tick(dt)
      assert.equal(checkpoint, j)
      assert.equal(state, 'play')
      assert.ok(!room.opened)
      assert.equal(startRoom.name, room.name)
    }
  }
  console.log('Run + double jump + autofire:', passed, 'of', total)
  assert.equal(passed, 0)
  assert.equal(total, 64)
  // A full first room using only player input. Land on the lower platform,
  // climb right, then reverse twice to reach the exit above the spawn.
  start(0)
  function jumpTo(x) {
    const target = checkpoint
    tap('jump')
    for (let t = 0; t < 190 && checkpoint === target; t++) {
      keys.delete('left')
      keys.delete('right')
      if (Math.abs(x - p.x) > 21) press(x > p.x ? 'right' : 'left')
      if (t === 38) tap('jump')
      tick(dt)
      if (p.ground) break
    }
    keys.delete('left')
    keys.delete('right')
  }
  for (const x of [356, 623, 334, 90]) jumpTo(x)
  assert.equal(checkpoint, 1)
  assert.equal(dead, 0)
  start(0, true)
  assert.equal(checkpoint, 1)
  assert.equal(room.name, routes[0][1][0])
  const before = save.wallet
  room.stars[0].got = true
  collect()
  collect()
  assert.ok(save.wallet - before <= 1)
  assert.equal(JSON.parse(localStorage.getItem(storeKey)).wallet, save.wallet)
  load(3, 0)
  p.x = room.options.wall - 17
  press('right')
  step(10)
  assert.ok(p.x < room.options.wall)
  tap('dash')
  step(16)
  assert.ok(p.x > room.options.wall)
  load(6, 1)
  const tint = room.phase
  tap('dash')
  assert.notEqual(room.phase, tint)
  load(2, 2)
  press('fire')
  step(120 * 13)
  assert.ok(dead > 0)
  load(1, 2)
  press('fire')
  step(120 * 8)
  assert.ok(dead > 0)
  load(0, 2)
  for (let i = 0; i < 2; i++) {
    for (const f of foes) f.hp = 0
    step(145)
    assert.equal(room.opened, i === 1)
  }

  // Distinct input sequences for each boss with the same endgame loadout.
  save.owned = ['prism', 'heart', 'boost']
  save.weapon = 'prism'
  for (const [i, distance, freq] of [
    [4, 180, 117],
    [9, 245, 95],
    [14, 220, 165],
  ]) {
    let jumpStart = -100
    start(i)
    checkpoint = roomCount() - 1
    spawn()
    press('fire')
    for (let t = 0; t < 120 * 55 && !respawn && boss.hp; t++) {
      const dx = boss.x - p.x
      keys.delete('left')
      keys.delete('right')
      if (i === 4 && bossShielded(boss)) {
        const dest = blocks[room.nodes.find((n) => n >= 0)]
        const target = center(dest) - p.x
        if (Math.abs(target) > 20) press(target > 0 ? 'right' : 'left')
        if (p.ground && p.ground !== dest) {
          press('jump')
          keys.delete('jump')
          jumpStart = t
        }
        if (t - jumpStart === 39) {
          press('jump')
          keys.delete('jump')
        }
      } else if (Math.abs(dx) > distance || Math.sign(dx) !== p.dir) press(dx > 0 ? 'right' : 'left')
      if (t % freq === 30 && !(i === 4 && bossShielded(boss))) {
        press('jump')
        keys.delete('jump')
      }
      if (
        !(i === 4 && bossShielded(boss)) &&
        shots.some((s) => s.enemy && Math.hypot(p.x - s.x, p.y - 20 - s.y) < 46) &&
        !p.cool
      ) {
        press('dash')
        keys.delete('dash')
      }
      tick(1 / 120)
    }

    assert.ok(boss.awakened)
    assert.equal(boss.hp, 0)
    assert.ok(p.hp > 0)
  }
  console.log('Saves, shop, first route, barriers, tide, timer, waves and three bosses passed')
}
