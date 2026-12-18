// image/waifu — satu file: metadata + kode fitur (gabungan dari engine2/plugins/image/waifu.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "waifu"
  ],
  "category": "image",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur waifu (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/image").split('\\').join('/')
module.exports = __vx.plugin("image/waifu", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/waifu.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  /**
   * Creator : The Daxx Life
   * 
   * note : don't claim this code
   */
  
  const axios = __vxDef(require("axios"));
  
  let handler = async (m, { conn, sock, reply }) => {
  	const client = conn || sock
  	const doReply = typeof reply === 'function' ? reply : typeof m.reply === 'function' ? m.reply.bind(m) : (txt) => client.sendMessage(m.chat, { text: txt }, { quoted: m })
  
  	try {
  		if (typeof global.react === 'function') {
  			await global.react(client, m, 'loading')
  		} else if (client.sendMessage) {
  			await client.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
  		}
  
  		const apiUrl = global.API('kyzz', '/api/image/waifu', { count: '10' }, 'apikey')
  		const { data } = await axios.get(apiUrl, { timeout: 15000 })
  
  		if (!data?.status || !Array.isArray(data?.result) || !data.result.length) {
  			throw new Error('Gambar waifu tidak ditemukan')
  		}
  
  		const imgUrl = data.result[Math.floor(Math.random() * data.result.length)]
  		await client.sendMessage(m.chat, {
  			image: { url: imgUrl },
  			caption: `✨ Random Image — Waifu`
  		}, { quoted: m })
  
  		if (typeof global.react === 'function') {
  			await global.react(client, m, 'success')
  		} else if (client.sendMessage) {
  			await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
  		}
  	} catch (e) {
  		console.error('[IMAGE:waifu]', e.response?.data || e)
  		if (typeof global.react === 'function') {
  			await global.react(client, m, 'error')
  		} else if (client.sendMessage) {
  			await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
  		}
  		doReply('❌ Gagal mengambil gambar Waifu.')
  	}
  }
  
  handler.help = ['waifu']
  handler.tags = ['image']
  handler.command = /^(waifu)$/i
  handler.limit = true
  handler.register = true
  
  const __vxDefault = handler
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
