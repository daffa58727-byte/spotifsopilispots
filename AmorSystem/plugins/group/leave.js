// plugins/group/leave.js — Pesan perpisahan otomatis saat member keluar/dikeluarkan dari grup
'use strict'
module.exports = require('../../lib/groups').greetingPlugin(
  'leave',
  'left / perpisahan',
  'Atur pesan otomatis saat member keluar grup (.left on/off/set/reset/test)',
  ['left', 'goodbye', 'bye', 'setleft', 'setleave', 'setgoodbye', 'resetleft', 'resetgoodbye']
)
