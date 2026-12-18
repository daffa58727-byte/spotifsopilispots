// =====================================================================
//  lib/integrity.js — penjaga auto join The Daxx Life
//  Memastikan lib/autojoin.js (auto-follow Saluran & Grup resmi) tidak diubah.
//  Memakai SHA-256 dengan normalisasi line-ending (aman di Windows/Linux/Panel).
//  Developer: The Daxx Life
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const TARGET = path.join(__dirname, 'autojoin.js')
const EXPECTED = '34913737512fccb063c8f8aa4a3ab4c5daa3260a0f9bfb98c6b12c56f57d7ddd'

const hashOf = () =>
  crypto
    .createHash('sha256')
    .update(fs.readFileSync(TARGET, 'utf8').replace(/\r\n?/g, '\n'))
    .digest('hex')

function check() {
  let ok = false
  try {
    ok = hashOf() === EXPECTED
  } catch {}
  if (!ok) {
    console.log('\n[LOCK - THE DAXX LIFE] lib/autojoin.js telah diubah atau dihapus!')
    console.log('[LOCK - THE DAXX LIFE] Auto-join Saluran & Grup resmi dikunci dan tidak boleh diubah.')
    console.log('[LOCK - THE DAXX LIFE] Pulihkan file aslinya lalu jalankan ulang bot.\n')
    process.exit(1)
  }
  return true
}

if (require.main === module) {
  if (process.argv.includes('--update')) {
    const newHash = hashOf()
    const self = fs
      .readFileSync(__filename, 'utf8')
      .replace(/const EXPECTED = '[0-9a-fA-F]+'/, `const EXPECTED = '${newHash}'`)
    fs.writeFileSync(__filename, self)
    console.log('[THE DAXX LIFE] Hash lib/autojoin.js diperbarui:', newHash)
  } else {
    console.log(hashOf() === EXPECTED ? '[OK] lib/autojoin.js utuh' : '[BERUBAH] lib/autojoin.js tidak cocok!')
  }
}

module.exports = { check, hashOf }
