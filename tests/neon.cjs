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
for (const name of ['campaign', 'economy', 'combat', 'game'])
  vm.runInContext(fs.readFileSync(__dirname + '/../docs/neon/' + name + '.js', 'utf8'), context, {
    filename: name,
  })
vm.runInContext(`(${checks})()`, context)
function checks() {
  assert.equal(save.wallet, 8)
  assert.equal(save.open, 5)
  start(1, true)
  assert.equal(checkpoint, 4)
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
  for (let i = 0; i < levels.length; i++) {
    if (i === 5) {
      buy('heart')
      buy('prism')
      assert.equal(save.weapon, 'prism')
    }
    start(i)
    clearKeys()
    press('right')
    press('fire')
    let jumpAt = -1,
      roof = 0
    for (let j = 0; j < 120 * 65 && state === 'play'; j++) {
      if (
        !p.ground &&
        blocks[roof + 1] &&
        p.x > blocks[roof + 1].x + (blocks[roof + 1].type === 'spike' ? 5 : 60)
      )
        keys.delete('right')
      if (p.ground) {
        press('right')
        roof = p.ground.j
        jumpAt = -1
        if (p.ground.type === 'boss' && boss.hp && p.x >= p.ground.x + 365) {
          keys.delete('right')
          if (boss.cd < 0.12 || (boss.cycle && boss.cd > 1.08 && boss.cd < 1.33)) {
            press('jump')
            keys.delete('jump')
          }
        } else if (p.ground.j < blocks.length - 1 && p.x >= p.ground.x + p.ground.w - 72) {
          press('jump')
          keys.delete('jump')
          jumpAt = j
        }
      }
      if (jumpAt >= 0 && j - jumpAt === 38) {
        press('jump')
        keys.delete('jump')
      }
      if (boss && !boss.hp) press('right')
      if (arena?.active && !arena.done) {
        const closest = foes
          .filter((f) => f.wave && f.hp)
          .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
        keys.delete('left')
        keys.delete('right')
        if (closest) {
          const dx = closest.x - p.x
          if (Math.sign(dx) !== p.dir || Math.abs(dx) > 260) press(dx > 0 ? 'right' : 'left')
          if (Math.abs(dx) < 85 && p.ground) {
            press('jump')
            keys.delete('jump')
          }
        }
      } else if (arena?.done) {
        keys.delete('left')
        press('right')
      }
      tick(1 / 120)
      if (respawn) press('right')
    }
    console.log('District', i + 1, state, 'in', Math.round(session), 'seconds with', dead, 'retries')
    assert.equal(state, 'won', 'Failed district ' + (i + 1))
    assert.equal(save.open, Math.min(i + 1, levels.length - 1))
    if (arena) assert.ok(arena.done)
    if (boss) assert.equal(boss.hp, 0)
  }

  assert.equal(save.current, null)
  assert.equal(Object.keys(save.best).length, 15)
  const balance = save.wallet
  start(0)
  press('dash')
  tick(1 / 120)
  assert.ok(p.dash > 0 && p.cool > 1)
  const hp = p.hp
  p.inv = 0
  hurt()
  assert.equal(p.hp, hp)
  stars[0].got = true
  collect()
  const earned = save.wallet
  assert.ok(earned === balance || earned === balance + 1)
  collect()
  assert.equal(save.wallet, earned)
  assert.equal(JSON.parse(localStorage.getItem(storeKey)).wallet, earned)
}
