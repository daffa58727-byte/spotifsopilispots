// ephoto/flag3dtext — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/flag3dtext.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "flag3dtext",
  "command": [
    "flag3dtext"
  ],
  "category": "image",
  "desc": "Fitur flag3dtext <teks>",
  "usage": ".flag3dtext <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/flag3dtext", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/flag3dtext.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/free-online-american-flag-3d-text-effect-generator-725.html', text);
  
  		const caption = `✅ *FLAG3DTEXT Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:flag3dtext]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *flag3dtext*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['flag3dtext <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['flag3dtext'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
