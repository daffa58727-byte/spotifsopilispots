// fun/fun-cekbego — satu file: metadata + kode fitur (gabungan dari engine2/plugins/fun/fun-cekbego.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekbego"
  ],
  "category": "fun",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekbego (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/fun-cekbego", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/fun-cekbego.js'
  const __vxExports = {};
  const { renderCekCanvas, getAvatarBuffer } = require("../../lib/ext/lib/canvas-fun.js");
  
  let handler = async (m, { conn, sock }) => {
  	const client = conn || sock;
  	if (typeof global.react === 'function') await global.react(client, m, 'loading');
  
  	const who = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
  	const avatarBuffer = await getAvatarBuffer(client, who);
  
  	const score = Math.floor(Math.random() * 101);
  	let verdict = '';
  
  	if (score < 20) verdict = 'Aman, masih waras dan punya akal sehat! 😇';
  	else if (score < 40) verdict = 'Bego dikit-dikit pas disuruh mikir logika~ 🙈';
  	else if (score < 60) verdict = 'Sering loading lama kalo diajak ngobrol! 🤦‍♂️';
  	else if (score < 80) verdict = 'Bego stadium 3, jangan biarin bikin keputusan! 😭';
  	else verdict = 'BEGO TANPA BATAS, OTAKNYA HILANG KETINGGALAN DI RUMAH! 💀';
  
  	const canvasBuffer = await renderCekCanvas({
  		title: '🤪 CEK TINGKAT BEGO 🤪',
  		name: `@${who.split('@')[0]}`,
  		score: `${score}%`,
  		ratingText: verdict,
  		avatarBuffer,
  		emoji: '🤪'
  	});
  
  	await client.sendMessage(
  		m.chat,
  		{
  			image: canvasBuffer,
  			caption: `🤪 CEK TINGKAT BEGO 🤪\n\n👤 *Target:* @${who.split('@')[0]}\n📊 *Hasil:* *${score}%*\n\n💬 *Penilaian:* _${verdict}_`,
  			mentions: [who]
  		},
  		{ quoted: m }
  	);
  
  	if (typeof global.react === 'function') await global.react(client, m, 'success');
  };
  
  handler.help = ['cekbego'];
  handler.tags = ['fun'];
  handler.command = /^(cekbego)$/i;
  handler.limit = true;
  handler.register = true;
  
  const __vxDefault = handler;
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
