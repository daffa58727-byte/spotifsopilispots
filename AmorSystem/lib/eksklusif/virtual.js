'use strict'
const { createStore } = require('../store')

const vStore = createStore('daxx_virtual_worlds', {
  wallet: {},
  aquariums: {},
  cafes: {},
  pets: {},
  gardens: {}
})

function getCoins(jid) {
  if (vStore.data.wallet[jid] === undefined) {
    vStore.data.wallet[jid] = 500
    vStore.save()
  }
  return vStore.data.wallet[jid]
}
function addCoins(jid, delta) {
  const cur = getCoins(jid)
  vStore.data.wallet[jid] = Math.max(0, cur + delta)
  vStore.flush()
  return vStore.data.wallet[jid]
}

const FISH_CATALOG = {
  cupang: { name: 'Cupang Halfmoon', emoji: '🐟', price: 100, sell: 180, beauty: 15 },
  koi: { name: 'Koi Kohaku', emoji: '🐠', price: 250, sell: 460, beauty: 35 },
  arwana: { name: 'Arwana Super Red', emoji: '🐉', price: 600, sell: 1150, beauty: 75 },
  hiu: { name: 'Hiu Mini Reef', emoji: '🦈', price: 1200, sell: 2300, beauty: 120 },
  paus: { name: 'Paus Biru Mini', emoji: '🐳', price: 2500, sell: 4900, beauty: 220 }
}

const COFFEE_MENU = {
  kopsu: { name: 'Es Kopi Susu Gula Aren', price: 90, rep: 5 },
  espresso: { name: 'Double Shot Espresso', price: 75, rep: 4 },
  matcha: { name: 'Iced Matcha Latte', price: 115, rep: 7 },
  caramel: { name: 'Caramel Macchiato', price: 135, rep: 9 },
  v60: { name: 'Manual Brew V60 Gayo', price: 160, rep: 12 }
}

const FLOWER_CATALOG = {
  mawar: { name: 'Mawar Merah', emoji: '🌹', price: 60, value: 130 },
  tulip: { name: 'Tulip Belanda', emoji: '🌷', price: 90, value: 200 },
  matahari: { name: 'Bunga Matahari', emoji: '🌻', price: 110, value: 240 },
  sakura: { name: 'Bunga Sakura', emoji: '🌸', price: 180, value: 390 },
  anggrek: { name: 'Anggrek Hitam Langka', emoji: '🌺', price: 320, value: 720 }
}

const PET_STAGES = [
  { stage: 0, name: 'Telur Misterius', emoji: '🥚', minExp: 0 },
  { stage: 1, name: 'Bayi Imut', emoji: '🐣', minExp: 50 },
  { stage: 2, name: 'Remaja Lincah', emoji: '🦊', minExp: 150 },
  { stage: 3, name: 'Dewasa Perkasa', emoji: '🦁', minExp: 320 },
  { stage: 4, name: 'Naga Legendaris', emoji: '🐉', minExp: 600 }
]

function getAquarium(jid) {
  return (vStore.data.aquariums[jid] ||= { water: 100, fish: [] })
}
function getCafe(jid, name) {
  return (vStore.data.cafes[jid] ||= { name: `Kafe ${name || 'Daxx'}`, level: 1, rep: 10, stock: { kopsu: 2 }, served: 0, dailySales: 0 })
}
function getPet(jid) {
  return vStore.data.pets[jid] || null
}
function getGarden(jid) {
  return (vStore.data.gardens[jid] ||= { plots: [], bouquets: {}, collected: [] })
}

module.exports = {
  vStore, getCoins, addCoins, FISH_CATALOG, COFFEE_MENU, FLOWER_CATALOG, PET_STAGES,
  getAquarium, getCafe, getPet, getGarden
}
