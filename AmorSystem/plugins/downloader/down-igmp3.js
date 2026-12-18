// downloader/down-igmp3 — satu file: metadata + kode fitur (gabungan dari engine2/plugins/downloader/down-igmp3.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "igaudio",
    "igmp3"
  ],
  "category": "downloader",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur igaudio (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/downloader").split('\\').join('/')
module.exports = __vx.plugin("downloader/down-igmp3", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/down-igmp3.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxNs = (m) => (m && m.__esModule ? m : (m !== null && (typeof m === 'object' || typeof m === 'function') ? Object.assign(Object.create(null), m, { default: m }) : { default: m }));
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const cheerio = __vxNs(require("cheerio"));
  
  let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) throw `Contoh:\n${usedPrefix + command} https://www.instagram.com/reel/xxxxx/`
  
    await m.react('🕒')
  
    try {
      let { data } = await axios.post(
        'https://reelsvideo.io/reel/',
        new URLSearchParams({
          id: text,
          locale: 'id',
          'cf-turnstile-response': '',
          tt: 'a66b23d8bfa4878536d788ac3d33d1a6',
          ts: Math.floor(Date.now() / 1000)
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'HX-Request': 'true',
            'HX-Trigger': 'main-form',
            'HX-Target': 'target',
            'HX-Current-URL': 'https://reelsvideo.io/id',
            'User-Agent': 'Mozilla/5.0',
            'Referer': 'https://reelsvideo.io/id'
          }
        }
      )
  
      const $ = cheerio.load(data)
      const mp3Link = $('a.type_audio').attr('href')
  
      if (!mp3Link) throw 'Audio tidak tersedia di reel ini.'
  
      await conn.sendMessage(m.chat, {
        audio: { url: mp3Link },
        mimetype: 'audio/mpeg'
      }, { quoted: global.fstatus })
  
    } catch (e) {
      m.reply(typeof e === 'string' ? e : '❌ Gagal mengambil audio Instagram.')
    }
  }
  
  handler.help = ['igaudio', 'igmp3']
  handler.tags = ['downloader']
  handler.command = /^(igaudio|igmp3)$/i
  handler.limit = true
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
