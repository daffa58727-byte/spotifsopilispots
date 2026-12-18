// lib/fmt.js — Sistem Tata Letak & UI Estetik "Amor Md" (Quote-Bar Clean Edition)
// Default preset: 'aesthetic' (gaya quote-bar `> `, status `✦`, judul `「 ... 」`, bullet `◇`, tanpa link portofolio)
// Preset lain tetap tersedia via .daxxui (aesthetic | crimson | cyber | minimal | royal)
'use strict'

const { createStore } = require('./store')

const uiStore = createStore('daxx_uistyle', { preset: 'aesthetic', quoteMeta: false })

const PRESETS = {
  aesthetic: {
    name: 'Aesthetic Quote',
    badge: '✦',
    quoteWrap: true,
    line: '──────────────────',
    title: (icon, t) => `「 ${icon ? icon + ' ' : ''}${t} 」`,
    boxTop: (h) => (h ? `「 ${h} 」` : ''),
    boxRow: (l) => (l.startsWith('◇') || l.startsWith('◈') || l.startsWith('✦') ? l : `◇ ${l}`),
    boxBot: () => '',
    divider: (h) => `「 ${h} 」`,
    bullet: '◇',
    foot: (b) => `◈ *${b}*`
  },
  crimson: {
    name: 'Crimson Obsidian',
    badge: '♦️',
    quoteWrap: false,
    line: '══════════════════════',
    title: (icon, t) => `♦️ ══【 ${icon ? icon + ' ' : ''}${t} 】══ ♦️`,
    boxTop: (h) => (h ? `┏━━━『 ${h} 』` : '┏━━━━━━━━━━━━━━'),
    boxRow: (l) => `┃ ${l}`,
    boxBot: () => '┗━━━━━━━━━━━━━━',
    divider: (h) => `━━━✦ ${h} ✦━━━`,
    bullet: '▸',
    foot: (b) => `— ♦️ *${b}* • _Exclusive System_`
  },
  cyber: {
    name: 'Cyber Matrix',
    badge: '⚡',
    quoteWrap: false,
    line: '▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬',
    title: (icon, t) => `⚡ ⟦ ${icon ? icon + ' ' : ''}${t} ⟧ ⚡`,
    boxTop: (h) => (h ? `▛━━〔 ${h} 〕` : '▛━━━━━━━━━━━━━━'),
    boxRow: (l) => `▌ ${l}`,
    boxBot: () => '▙━━━━━━━━━━━━━━',
    divider: (h) => `═◈═ ${h} ═◈═`,
    bullet: '›',
    foot: (b) => `// ⚡ *${b}* :: _Core v3_`
  },
  minimal: {
    name: 'Clean Minimal',
    badge: '▫️',
    quoteWrap: false,
    line: '──────────────────────',
    title: (icon, t) => `${icon ? icon + ' ' : ''}*${t}*`,
    boxTop: (h) => (h ? `▸ *${h}*` : ''),
    boxRow: (l) => `  ${l}`,
    boxBot: () => '',
    divider: (h) => `── *${h}* ──`,
    bullet: '•',
    foot: (b) => `_${b}_`
  },
  royal: {
    name: 'Royal Sovereign',
    badge: '👑',
    quoteWrap: false,
    line: '❖════════════════════❖',
    title: (icon, t) => `👑 ⟪ ${icon ? icon + ' ' : ''}${t} ⟫ 👑`,
    boxTop: (h) => (h ? `╔═══❖ ${h}` : '╔══════════════'),
    boxRow: (l) => `║ ${l}`,
    boxBot: () => '╚══════════════❖',
    divider: (h) => `❖── ${h} ──❖`,
    bullet: '❖',
    foot: (b) => `👑 *${b}* • _Sovereign Edition_`
  }
}

if (uiStore.data.preset !== 'aesthetic') { uiStore.data.preset = 'aesthetic'; try { uiStore.flush() } catch {} }
const getPreset = () => PRESETS.aesthetic
const setPreset = (key) => {
  const k = String(key || '').toLowerCase()
  if (!PRESETS[k]) return null
  uiStore.data.preset = k
  uiStore.flush()
  return PRESETS[k]
}
const getUiStore = () => uiStore

// Bungkus setiap baris dengan `> ` agar tampil garis vertikal estetik di WhatsApp
function wrapQuote(text) {
  const p = getPreset()
  if (!p.quoteWrap) return text
  return String(text || '')
    .split('\n')
    .map((line) => {
      if (line.startsWith('> ')) return line
      const trimmed = line.trim()
      if (trimmed === '' || trimmed === '>') return ''
      return `> ${line}`
    })
    .join('\n')
}

const LINE = '══════════════════════'
const brand = () => String(global.botname || 'Amor Md')
const foot = () => getPreset().foot(brand())

const up = (s) => String(s || '').replace(/[-_]+/g, ' ').trim().toUpperCase()
const has = (v) => v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim() !== '-'

const bold = (str) =>
  [...String(str)]
    .map((c) => {
      const n = c.codePointAt(0)
      if (n >= 65 && n <= 90) return String.fromCodePoint(0x1d5d4 + n - 65)
      if (n >= 97 && n <= 122) return String.fromCodePoint(0x1d5ee + n - 97)
      if (n >= 48 && n <= 57) return String.fromCodePoint(0x1d7ec + n - 48)
      return c
    })
    .join('')

const spaced = (str) => (getPreset().quoteWrap ? `✦ ${String(str).trim()}` : `❖ ${String(str).toUpperCase()} ❖`)

const row = ([k, v, e]) =>
  getPreset().quoteWrap
    ? `◇ ${k} : ${v}`
    : `${e ? `${e} ` : `${getPreset().bullet} `}*${k}* › ${v}`
const titleLine = (icon, t) => getPreset().title(icon, getPreset().quoteWrap ? up(t) : bold(up(t)))
const box = (head, lines) => {
  const p = getPreset()
  const out = []
  const top = p.boxTop(head ? bold(up(head)) : '')
  if (top) out.push(top)
  for (const l of lines) out.push(p.boxRow(l))
  const bot = p.boxBot()
  if (bot) out.push(bot)
  return out.join('\n')
}
const divider = (head) => getPreset().divider(bold(up(head)))

function card({ icon = '♦️', title = '', status = '', rows = [], boxTitle = 'Informasi', sections = [], text = '', tip = '', footer = true } = {}) {
  const out = []
  if (status) out.push(getPreset().quoteWrap ? `✦ ${icon ? icon + ' ' : ''}${status}` : `*${spaced(status)}*`)
  out.push(titleLine(icon, title))
  if (text) out.push('', String(text).trim())
  const base = rows.filter((r) => r && has(r[1])).map(row)
  if (base.length) out.push('', box(boxTitle, base))
  for (const sec of sections) {
    const rs = (sec.rows || []).filter((r) => r && has(r[1])).map(row)
    const ls = (sec.lines || []).filter(Boolean)
    if (!rs.length && !ls.length) continue
    out.push('', divider(sec.head), ...(rs.length ? [box('', rs)] : []), ...ls)
  }
  if (tip) out.push('', getPreset().quoteWrap ? `◈ ${tip}` : `_💡 ${tip}_`)
  if (footer) out.push('', typeof footer === 'string' ? footer : foot())
  return wrapQuote(out.join('\n'))
}

function usage({ prefix = '.', command = '', desc = '', format = '', examples = [], notes = [] } = {}) {
  const ex = [].concat(examples).filter(Boolean)
  return card({
    icon: '📖',
    status: 'Panduan Perintah',
    title: command,
    text: desc,
    rows: [
      ...(format ? [['Format', `${prefix}${command} ${format}`.trim(), '📌']] : []),
      ...ex.map((e, i) => [`Contoh ${ex.length > 1 ? i + 1 : ''}`.trim(), e, '▸'])
    ],
    boxTitle: 'Cara Pakai',
    tip: [].concat(notes).filter(Boolean).join(' • ')
  })
}
const ok = (msg, rows = []) => card({ icon: '✅', status: 'Sukses', title: 'Berhasil', text: msg, rows })
const fail = (msg, tip = '') => card({ icon: '❌', status: 'Gagal', title: 'Gagal', text: msg, tip })

const ROW_ICON = [
  [/^(judul|title)$|^nama( file| lagu| grup| bot)?$|^name$/i, '📝'], [/uploader|author|artis|channel|pembuat|creator|dari$|pengirim/i, '👤'],
  [/view|tonton|putar/i, '👁️'], [/like|suka/i, '❤️'], [/komen|comment/i, '💬'], [/share|bagikan/i, '🔁'], [/simpan|favorit|save/i, '🔖'],
  [/durasi|duration|lama/i, '⏱️'], [/ukuran|size|berat/i, '📦'], [/kualitas|resolusi|quality/i, '🎞️'], [/sumber|link|url|source|situs/i, '🔗'],
  [/tipe|jenis|type|media|kategori/i, '🏷️'], [/total|jumlah|item|count/i, '🧮'], [/ekstensi|format/i, '🧩'], [/repo|folder/i, '📁'], [/^id$|jid|nomor id/i, '🆔'],
  [/wilayah|region|negara|lokasi|kota|tempat/i, '🌍'], [/tanggal|tgl|upload|rilis|dibuat|waktu|jam|hari|date/i, '📅'], [/musik|sound|lagu|audio/i, '🎵'],
  [/deskripsi|bio|caption|keterangan|pesan|catatan/i, '📄'], [/uptime|aktif|runtime/i, '⏳'], [/mode/i, '⚙️'], [/prefix/i, '🔣'], [/fitur|plugin|perintah|command/i, '🧩'],
  [/user|pengguna|member|anggota|pemain|peserta/i, '👥'], [/node|versi|version/i, '🟢'], [/^os$|sistem/i, '🖥️'], [/cpu|prosesor|core/i, '🧠'], [/load|beban/i, '📈'],
  [/ram|memori|memory|storage|disk/i, '💾'], [/saldo|uang|money|bank|dompet|harga|biaya|tarif|hadiah|gaji|bayar|rp|total bayar/i, '💰'], [/level|lv/i, '🏅'], [/exp|xp|poin/i, '✨'],
  [/limit|kuota|sisa/i, '🎟️'], [/status|kondisi/i, '📡'], [/nomor|nomer|telp|hp|wa\b|number/i, '📱'], [/hasil|result|jawaban|skor|nilai/i, '🎯'], [/ping|latensi|kecepatan|speed/i, '⚡'],
  [/umur|usia|lahir/i, '🎂'], [/gender|kelamin/i, '🚻'], [/zodiak|shio/i, '♈'], [/cuaca|suhu|angin|hujan/i, '🌦️'], [/owner|admin/i, '👑'], [/grup|group/i, '👥'], [/warna|color/i, '🎨'],
  [/bahasa|language/i, '🌐'], [/email|mail/i, '📧'], [/password|kata sandi|kunci|key|token/i, '🔑'], [/peringkat|rank|juara/i, '🏆'], [/target|tujuan|penerima/i, '🎯'], [/alasan|sebab/i, '❓']
]
const rowIcon = (label, fb = '▸') => (ROW_ICON.find(([re]) => re.test(String(label).trim())) || [, fb])[1]

const jidNum = (j) => String(j || '').split('@')[0].split(':')[0]
const nowWib = () =>
  new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).replace('.', ':') + ' WIB'

async function groupCard(sock, from, { icon = '👥', title, by, targets = [], ok: okCnt, total, rows = [], note = '' } = {}) {
  let subject = '-'
  let size = ''
  try {
    const md = await sock.groupMetadata(from)
    subject = md.subject || '-'
    size = `${md.participants.length} anggota`
  } catch {}
  const mentions = [...new Set([by, ...targets].filter(Boolean))]
  const lines = [
    ['Grup', subject, '👥'],
    ['Anggota', size, '🧮'],
    ['Eksekutor', by ? `@${jidNum(by)}` : '', '👤'],
    ...(targets.length ? [['Target', targets.map((t) => `@${jidNum(t)}`).join(', '), '🎯']] : []),
    ...(total !== undefined ? [['Hasil', okCnt === total ? `✅ ${okCnt}/${total} berhasil` : okCnt ? `⚠️ ${okCnt}/${total} berhasil` : `❌ 0/${total} berhasil`, '📊']] : []),
    ...rows,
    ['Waktu', nowWib(), '🕒']
  ]
  return { text: card({ icon, title, rows: lines, tip: note }), mentions }
}

const USAGE_START = /^(masukkan|masukan|kirim|isi|reply|balas|ketik|tulis|gunakan|pakai|tag|pilih|format|cara|contoh|sertakan|tentukan|berikan|tambahkan)\b/i
const FAIL_START = /^(❌|⚠️|🚫|✖️)/u
const OK_START = /^(✅|☑️|✔️)/u
const FAIL_WORD = /^(gagal|tidak (bisa|ada|dapat|ditemukan|valid|dikenali|didukung|cukup|boleh)|terlalu|maksimal|minimal|belum|bukan|ffmpeg belum|modul .* belum|antrian .* penuh|stiker animasi belum|server |link tidak|format tidak|nomor tidak|perintah tidak)/i
const KV = /^([A-Za-zÀ-ÿ][^:：\n*_`]{0,28}?)\s*[:：]\s+(\S.*)$/

function styled(t) {
  const lines = t.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return 'skip'
  const first = lines[0]
  if (/^>/.test(first) || /^[┌┏╭╔▛♦️⚡👑]/u.test(first) || /[《「【⟦⟪]/.test(first)) return 'skip'
  if (/^\[\s*(\S\s){2,}/.test(first) || lines.some((l) => /^(✦┈┈๑|━━━✦|═◈═|❖──)/.test(l))) return 'skip'
  if (/```/.test(t)) return 'skip'
  if (lines.slice(0, 4).some((l) => /^[-─—―=_~═]{6,}$/.test(l))) return 'titled'
  if (/^\p{Extended_Pictographic}?️?\s*\*[^*\n]{2,60}\*/u.test(first)) return 'titled'
  return ''
}

function kvParse(l) {
  let m = l.match(/^\s*[▬◉➥◦•›»▪️▸❖-]*\s*(?:\p{Extended_Pictographic}️?\s*)?\*([^*\n]+?):?\*\s*[:›]?\s+(\S.*)$/u)
  if (m) return [m[1].trim(), m[2], rowIcon(m[1])]
  m = l.match(/^\s*[▬◉➥◦•›»▸❖]\s*([^:：\n*]{1,28}?)\s*[:：]\s+(\S.*)$/)
  if (m) return [m[1].trim(), m[2], rowIcon(m[1])]
  return null
}

function layout(lines, { boxTitle = 'Detail', plainKv = false } = {}) {
  const out = []
  let run = []
  let head = boxTitle
  const flush = () => {
    if (run.length) out.push(box(head, run.map(row)))
    run = []
  }
  for (const raw of lines) {
    const tr = raw.trim()
    if (!tr) { flush(); if (out.length && out[out.length - 1] !== '') out.push(''); continue }
    if (/^[-─—―=_~═]{6,}$/.test(tr)) { flush(); continue }
    const sub = tr.match(/^(?:\p{Extended_Pictographic}️?\s*)?\*([^*\n]+)\*:?$/u)
    if (sub) { flush(); out.push(divider(sub[1].trim())); head = ''; continue }
    let kv = kvParse(raw)
    if (!kv && plainKv) {
      const m = tr.match(KV)
      if (m && !/^https?$/i.test(m[1]) && m[1].split(/\s+/).length <= 4) kv = [m[1].trim(), m[2], rowIcon(m[1])]
    }
    if (kv) run.push(kv)
    else { flush(); out.push(tr) }
  }
  flush()
  while (out.length && out[out.length - 1] === '') out.pop()
  return out.join('\n')
}

function normalizeTitled(t, meta) {
  const lines = t.split('\n').map((l) => l.replace(/\s+$/, ''))
  while (lines.length && (!lines[0].trim() || /^[-─—―=_~═]{6,}$/.test(lines[0].trim()))) lines.shift()
  const head = lines.shift().trim()
  const hm = head.match(/^(\p{Extended_Pictographic}️?)?\s*\*([^*\n]+)\*\s*(.*)$/u)
  const icon = hm[1] || meta.icon || getPreset().badge
  const out = [titleLine(icon, hm[2].trim())]
  const rest = [...(hm[3] ? [hm[3].replace(/^[—–:-]\s*/, '')] : []), ...lines]
  while (rest.length && (!rest[rest.length - 1].trim() || /^[-─—―=_~═]{6,}$/.test(rest[rest.length - 1].trim()) || /^©/.test(rest[rest.length - 1].trim()))) rest.pop()
  while (rest.length && !rest[0].trim()) rest.shift()
  out.push('', layout(rest), '', foot())
  return wrapQuote(out.join('\n'))
}

function bodyOf(lines) {
  return layout(lines, { plainKv: true })
}

function auto(text, meta = {}) {
  const t = String(text ?? '').replace(/\r/g, '').trim()
  if (!t || t.length > 3500) return text
  const st = styled(t)
  if (st === 'skip') return t.startsWith('> ') ? text : wrapQuote(t)
  if (st === 'titled') return normalizeTitled(t, meta)
  const cmd = String(meta.command || '').toLowerCase()
  const title = meta.title || cmd
  const lines = t.split('\n')
  const first = lines[0].trim()
  const prefix = meta.prefix || global.prefix || '.'
  const body = (arr) => bodyOf(arr.map((l) => l.trim()))

  if (meta.kind === 'denied') return card({ icon: '🚫', status: 'Akses Terbatas', title: 'Akses Ditolak', text: t })
  if (meta.kind === 'error') return card({ icon: '⚠️', status: 'System Alert', title: 'Terjadi Kendala', text: t, tip: `Laporkan langsung ke owner dengan ${prefix}report <keluhan>` })

  if (FAIL_START.test(first) || FAIL_WORD.test(first)) {
    const msg = t.replace(FAIL_START, '').trim()
    return card({ icon: '❌', status: 'Gagal', title: cmd || 'Gagal', text: body(msg.split('\n')), tip: cmd ? `Cek panduan: ${prefix}menu` : '' })
  }
  if (OK_START.test(first)) {
    const rest = t.replace(OK_START, '').trim().split('\n')
    return card({ icon: '✅', status: 'Sukses', title: cmd || 'Berhasil', text: body(rest) })
  }
  if (USAGE_START.test(first) || /(^|\n)\s*(contoh|format)\s*\d*\s*:/i.test(t)) {
    const desc = []
    const ex = []
    for (const l of lines.map((x) => x.trim()).filter(Boolean)) {
      if (/^(contoh|format)\s*\d*\s*:/i.test(l) || (l.startsWith(prefix) && /^[a-z0-9]/i.test(l.slice(prefix.length)))) ex.push(l.replace(/^(contoh|format)\s*\d*\s*:\s*/i, ''))
      else desc.push(l)
    }
    return card({
      icon: '📖',
      status: 'Panduan',
      title: cmd || title,
      text: desc.length ? desc.join('\n') : 'Ikuti format perintah di bawah ini.',
      rows: ex.map((e, i) => [`Contoh ${ex.length > 1 ? i + 1 : ''}`.trim(), e, '▸']),
      boxTitle: 'Cara Pakai'
    })
  }

  return wrapQuote([titleLine(meta.icon || getPreset().badge, title), '', body(lines), '', foot()].join('\n'))
}

function metaQuote() {
  const who = String(global.ownername || global.botname || 'Amor Md')
  return {
    key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast', id: `DX${Date.now().toString(36).toUpperCase()}` },
    message: { conversation: `♦️ ${who} • Verified System` }
  }
}

function install(sock) {
  if (sock.__fmt) return
  sock.__fmt = true
  const orig = sock.sendMessage.bind(sock)
  const rui = require('./richui')
  const denied = () => new Set(Object.values(global.__mess?.only || {}))
  sock.sendMessage = async (jid, content, options) => {
    try {
      if (
        content &&
        typeof content.text === 'string' &&
        Object.keys(content).every((k) => k === 'text' || (k === 'mentions' && !content.mentions?.length)) &&
        typeof jid === 'string' &&
        !/@(newsletter|broadcast)$|^status@/.test(jid)
      ) {
        const meta = rui.current()
        if (meta && meta.command && !meta.plain && global.uiFormat !== false) {
          const kind = denied().has(content.text) ? 'denied' : content.text === global.__mess?.error?.fitur ? 'error' : undefined
          const styledText = auto(content.text, { ...meta, kind, prefix: global.__prefix })
          if (styledText !== content.text) content = { ...content, text: styledText }
        }
      } else if (content && typeof content.caption === 'string' && content.caption.trim().length > 3 && typeof jid === 'string' && !/@(newsletter|broadcast)$|^status@/.test(jid)) {
        const meta = rui.current()
        if (meta && meta.command && !meta.plain && global.uiFormat !== false) {
          const cap = auto(content.caption, { ...meta, prefix: global.__prefix })
          if (cap !== content.caption && cap.length <= 1024) content = { ...content, caption: cap }
          if (require('./uimode').isNative()) content = { ...content, caption: require('./fa').strip(content.caption).replace(/^[ \t]+(?=[*_\w])/gm, '').replace(/\n{3,}/g, '\n\n') }
        }
      }
    } catch (err) {
      console.log('[DAXX-UI] fallback plain:', err.message)
    }

    // Tidak lagi memakai fake Meta AI Payment quote bawaan script lama secara default (bersih & natural)
    if (uiStore.data.quoteMeta === true) {
      try {
        const m2 = rui.current()
        const isMsg = content && (typeof content.text === 'string' || typeof content.caption === 'string')
        if (isMsg && m2 && m2.command && !m2.plain && typeof jid === 'string' && !/@(newsletter|broadcast)$|^status@/.test(jid)) {
          options = { ...(options || {}), quoted: metaQuote() }
        }
      } catch {}
    }

    // Fake Document 999TB wajib tampil di setiap balasan teks command, KECUALI .hidetag (dan aliasnya)
    try {
      if (
        global.allCmdFakeDoc !== false &&
        content &&
        typeof content === 'object' &&
        typeof content.text === 'string' &&
        content.text.trim() &&
        typeof jid === 'string' &&
        !/@(newsletter|broadcast)$|^status@/.test(jid) &&
        !content.document &&
        !content.image &&
        !content.video &&
        !content.audio &&
        !content.sticker &&
        !content.edit &&
        !content.delete &&
        !content.react &&
        !content.poll &&
        !content.contacts &&
        !content.location &&
        !content.buttons &&
        !content.interactiveButtons &&
        !content.sections &&
        !content.listMessage &&
        !content.templateMessage &&
        !content.buttonsMessage &&
        !content.interactiveMessage &&
        !content.carousel &&
        !content.album &&
        !content.rich &&
        !content.richMessage &&
        !content.forward &&
        !/^(Evaling|Executing|Loading)\.{0,3}$/i.test(content.text.trim())
      ) {
        const mCmd = rui.current()
        if (mCmd && mCmd.command) {
          const skipList = new Set(
            ['hidetag', 'h', 'ht', 'htpremium', 'hidetagpremium', 'htprem', 'jpmht', 'jpmhidetag', 'tag']
              .concat(Array.isArray(global.fakeDocExclude) ? global.fakeDocExclude : [])
              .map((x) => String(x).toLowerCase())
          )
          const cmdName = String(mCmd.command).toLowerCase()
          const aliases = Array.isArray(mCmd.aliases) ? mCmd.aliases.map((x) => String(x).toLowerCase()) : []
          const excluded = skipList.has(cmdName) || aliases.some((a) => skipList.has(a))

          if (!excluded) {
            const thumb = require('./thumb')
            const doc = await thumb.fakeDoc()
            const { text: bodyText, ...restContent } = content
            content = {
              ...restContent,
              document: doc.document,
              mimetype: doc.mimetype,
              title: doc.title,
              fileName: doc.fileName,
              fileLength: doc.fileLength,
              pageCount: doc.pageCount,
              jpegThumbnail: doc.jpegThumbnail,
              caption: bodyText
            }
          }
        }
      }
    } catch (err) {
      console.log('[FAKEDOC] fallback teks biasa:', err.message)
    }

    return orig(jid, content, options)
  }
}

module.exports = {
  LINE, foot, row, rowIcon, titleLine, card, usage, ok, fail, auto, install,
  groupCard, nowWib, jidNum, bold, spaced, box, divider, metaQuote,
  PRESETS, getPreset, setPreset, getUiStore, wrapQuote
}
