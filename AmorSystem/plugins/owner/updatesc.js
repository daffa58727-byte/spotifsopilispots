'use strict'
/**
 * plugins/owner/updatesc.js — Auto-Update Script dari GitHub (Amor Md)
 * Repo: https://github.com/daffa58727-byte/spotifsopilispots
 * Melindungi settings.js, database/, session/, dan node_modules/ agar user tidak perlu setting ulang.
 */

const fs = require('fs')
const path = require('path')
const os = require('os')
const axios = require('axios')
const AdmZip = require('adm-zip')

const REPO_OWNER = 'daffa58727-byte'
const REPO_NAME = 'spotifsopilispots'
const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`
const UA = 'Amor-Md-Updater/1.1'

// File & folder yang DILINDUNGI (tidak akan ditimpa saat update)
const PROTECTED_FILES = new Set([
  'settings.js',
  'amorsystem/settings.js',
  '.env',
  'amorsystem/.env'
])

const PROTECTED_DIRS = [
  'database/',
  'amorsystem/database/',
  'session/',
  'amorsystem/session/',
  'sessions/',
  'amorsystem/sessions/',
  'auth/',
  'amorsystem/auth/',
  'node_modules/',
  '.git/'
]

function isProtected(relPath) {
  const norm = String(relPath || '').replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase()
  if (!norm) return true
  if (PROTECTED_FILES.has(norm)) return true
  for (const dir of PROTECTED_DIRS) {
    if (norm === dir.slice(0, -1) || norm.startsWith(dir)) return true
  }
  return false
}

function resolveProjectRoot() {
  const cwd = process.cwd()
  // Jika bot dijalankan lewat index.js yang melakukan process.chdir('AmorSystem')
  if (path.basename(cwd).toLowerCase() === 'amorsystem') {
    return path.resolve(cwd, '..')
  }
  return cwd
}

async function downloadRepoZip() {
  const candidates = [
    `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/zipball`,
    `https://github.com/${REPO_OWNER}/${REPO_NAME}/archive/refs/heads/main.zip`,
    `https://github.com/${REPO_OWNER}/${REPO_NAME}/archive/refs/heads/master.zip`
  ]

  let lastErr = null
  for (const url of candidates) {
    try {
      const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 60000,
        maxRedirects: 5,
        headers: { 'User-Agent': UA }
      })
      const buf = Buffer.from(res.data)
      if (buf.length > 1000) return buf
    } catch (e) {
      lastErr = e
      console.log('[UPDATESC] gagal dari', url, '->', e.message)
    }
  }
  throw new Error(lastErr?.message || 'Gagal mengunduh arsip dari GitHub.')
}

module.exports = {
  name: 'updatesc',
  command: ['updatesc', 'updatebot', 'gitupdate'],
  category: 'owner',
  owner: true,
  emoji: '🔄',
  desc: 'Auto-update script Amor Md dari GitHub (tanpa menimpa settings.js & database)',
  usage: '.updatesc [restart]',
  async run({ args, isOwner, reply, react }) {
    const brand = global.botname || 'Amor Md'
    if (isOwner === false) {
      return reply(`> ✦ ❌ Perintah ini khusus untuk *Owner ${brand}*.\n> ◈ *${brand}*`)
    }

    const autoRestart = /\b(restart|reboot|reload)\b/i.test((args || []).join(' '))
    if (react) await react('⏳')

    await reply(
      `> ✦ 🔄 *MEMULAI UPDATE SCRIPT*\n\n` +
      `> ◇ Repo : ${REPO_URL}\n` +
      `> ◇ Mengunduh pembaruan terbaru dari GitHub...\n` +
      `> ◇ File \`settings.js\`, \`database/\`, dan \`session/\` aman (tidak ditimpa).\n\n` +
      `> ◈ *${brand}*`
    )

    let tmpZip = ''
    try {
      const zipBuf = await downloadRepoZip()
      tmpZip = path.join(os.tmpdir(), `amor-update-${Date.now()}.zip`)
      fs.writeFileSync(tmpZip, zipBuf)

      const zip = new AdmZip(tmpZip)
      const entries = zip.getEntries()
      if (!entries.length) throw new Error('File ZIP dari GitHub kosong.')

      const projectRoot = resolveProjectRoot()
      let updatedCount = 0
      let skippedCount = 0

      for (const entry of entries) {
        if (entry.isDirectory) continue

        // GitHub zipball selalu memiliki 1 folder root (mis. daffa58727-byte-spotifsopilispots-xxxx/...)
        const parts = entry.entryName.replace(/\\/g, '/').split('/')
        if (parts.length <= 1) continue
        let rel = parts.slice(1).join('/')

        // Jika di dalam repo ada folder pembungkus tambahan 'Amor-Md/'
        if (rel.startsWith('Amor-Md/')) rel = rel.slice('Amor-Md/'.length)
        if (!rel) continue

        if (isProtected(rel)) {
          skippedCount++
          continue
        }

        const destPath = path.resolve(projectRoot, rel)
        // Keamanan path traversal
        if (!destPath.startsWith(projectRoot)) continue

        fs.mkdirSync(path.dirname(destPath), { recursive: true })
        fs.writeFileSync(destPath, entry.getData())
        updatedCount++
      }

      if (react) await react('✅')
      await reply(
        `> ✦ ✅ *UPDATE SCRIPT SELESAI*\n\n` +
        `> ◇ File diperbarui : *${updatedCount}* file\n` +
        `> ◇ File dilindungi : *${skippedCount}* file (\`settings.js\`, \`database/\`, dll)\n` +
        `> ◇ Sumber : ${REPO_URL}\n` +
        `> ◇ ${autoRestart ? 'Bot akan restart otomatis dalam 3 detik...' : 'Silakan *restart bot* agar perubahan langsung aktif.'}\n\n` +
        `> ◈ *${brand}*`
      )

      if (autoRestart) {
        setTimeout(() => process.exit(0), 3000)
      }
    } catch (err) {
      if (react) await react('❌')
      return reply(
        `> ✦ ❌ *UPDATE GAGAL*\n\n` +
        `> ◇ ${err.message}\n` +
        `> ◇ Pastikan repo GitHub bersifat *Public* dan koneksi server lancar.\n\n` +
        `> ◈ *${brand}*`
      )
    } finally {
      if (tmpZip) {
        try { fs.unlinkSync(tmpZip) } catch {}
      }
    }
  }
}
