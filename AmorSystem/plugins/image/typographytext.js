// ephoto/typographytext — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/typographytext.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "typographytext",
  "command": [
    "typographytext"
  ],
  "category": "image",
  "desc": "Fitur typographytext <teks>",
  "usage": ".typographytext <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/typographytext", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/typographytext.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/create-typography-text-effect-on-pavement-online-774.html', text);
  
  		const caption = `✅ *TYPOGRAPHYTEXT Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:typographytext]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *typographytext*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['typographytext <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['typographytext'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
