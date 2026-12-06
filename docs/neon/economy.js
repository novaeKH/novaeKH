'use strict'
const gear = {
  pulse: { name: 'Пульс', desc: 'Быстрые одиночные импульсы', price: 0, color: '#58fff1' },
  frost: { name: 'Иней', desc: 'Замедляет мобов на 1,6 с', price: 6, color: '#9ccaff' },
  prism: { name: 'Призма', desc: 'Веер из трёх искр вблизи', price: 14, color: '#ff8add' },
  magnet: { name: 'Магнит', desc: 'Притягивает кристаллы с 115 пикселей', price: 5 },
  heart: { name: 'Запасная жизнь', desc: 'Четвёртое сердце при старте и у флага', price: 12 },
  boost: { name: 'Ионные лапы', desc: 'Рывок готов через 0,8 с вместо 1,4', price: 9 },
  aurora: { name: 'Полярный шарф', desc: 'Бирюзовый шарф и звёздный след', price: 8 },
}
function initWallet() {
  if (save.wallet === undefined) {
    save.records = { ...save.best }
    if (save.current) {
      const { level, got } = save.current
      save.records[level] = Math.max(save.records[level] || 0, got?.filter(Boolean).length || 0)
    }
    save.wallet = Object.values(save.records).reduce((a, b) => a + b, 0)
    if (save.best?.[4] !== undefined) save.open = Math.max(save.open || 0, 5)
  }
  save.owned ??= []
  save.weapon ??= 'pulse'
  save.caches ??= {}
  if (save.campaign !== 3) {
    save.classicTimes = save.times || {}
    save.times = {}
    save.campaign = 3
  }
  save.times ??= {}
  persist()
}
const owns = (id) => id === 'pulse' || save.owned.includes(id)
const maxHP = () => (owns('heart') ? 4 : 3)
function collect() {
  const count = stars.filter((s) => s.got).length
  if (count > (save.records[level] || 0)) {
    save.wallet += count - (save.records[level] || 0)
    save.records[level] = count
  }
  savePoint()
}
function buy(id) {
  const item = gear[id]
  if (!owns(id)) {
    if (save.wallet < item.price) return
    save.wallet -= item.price
    save.owned.push(id)
    if (id === 'heart' && p && p.hp > 0) p.hp++
  }
  if (item.color) save.weapon = id
  if (id === 'aurora') save.scarf = !save.scarf
  persist()
}
function shop(back = title) {
  state = 'shop'
  menu(
    'МАГАЗИН  /  ♦ ' + save.wallet,
    'Мастерская',
    'За каждый новый кристалл сверх рекорда получаешь ♦1. Финиш даёт ♦3, повторный — ♦1. Синяя капсула даёт ещё ♦3 один раз.',
    [],
  )
  for (const [id, item] of Object.entries(gear)) {
    const active = item.color ? save.weapon === id : id === 'aurora' ? save.scarf : owns(id)
    const button = document.createElement('button')
    button.disabled = (!owns(id) && item.price > save.wallet) || (active && id !== 'aurora')
    button.className = active ? 'equipped' : ''
    const action = !owns(id)
      ? '♦ ' + item.price
      : active
        ? id === 'aurora'
          ? 'Снять'
          : '✓'
        : item.color
          ? 'Выбрать'
          : 'Надеть'
    button.innerHTML =
      '<strong>' + item.name + '</strong><em>' + action + '</em><small>' + item.desc + '</small>'
    button.onclick = () => {
      buy(id)
      tone(760)
      shop(back)
    }
    $('#actions').append(button)
  }
  const exit = document.createElement('button')
  exit.textContent = '← Назад'
  exit.onclick = back
  $('#actions').append(exit)
}
