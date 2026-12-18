// plugins/group/welcome.js — Pesan sambutan otomatis saat member baru masuk grup
'use strict'
module.exports = require('../../lib/groups').greetingPlugin(
  'welcome',
  'welcome',
  'Atur sambutan otomatis saat member masuk grup (.welcome on/off/set/reset/test)',
  ['setwelcome', 'resetwelcome', 'wc']
)
