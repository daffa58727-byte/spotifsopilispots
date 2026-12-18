'use strict'
// Entry point utama Amor Md — menjalankan seluruh sistem dari folder AmorSystem/
const path = require('path')
const systemDir = path.join(__dirname, 'AmorSystem')
process.chdir(systemDir)
require(path.join(systemDir, 'bot.js'))
