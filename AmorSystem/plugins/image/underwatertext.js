// ephoto/underwatertext — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/underwatertext.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "underwatertext",
  "command": [
    "underwatertext"
  ],
  "category": "image",
  "desc": "Fitur underwatertext <teks>",
  "usage": ".underwatertext <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/underwatertext", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/underwatertext.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/3d-underwater-text-effect-online-682.html', text);
  
  		const caption = `✅ *UNDERWATERTEXT Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:underwatertext]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *underwatertext*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['underwatertext <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['underwatertext'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
