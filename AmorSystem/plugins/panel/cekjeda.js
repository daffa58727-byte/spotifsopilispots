// panel/cekjeda — satu file: metadata + kode fitur (gabungan dari engine7/plugins/panel/cekjeda.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "cekjeda",
  "command": [
    "cekjeda",
    "jedastatus",
    "statusjeda"
  ],
  "category": "panel",
  "desc": "Cek status jeda panel create",
  "usage": ".cekjeda",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/panel").split('\\').join('/')
module.exports = __vx.plugin("panel/cekjeda", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekjeda.js'
  const __vxNs = (m) => (m && m.__esModule ? m : (m !== null && (typeof m === 'object' || typeof m === 'function') ? Object.assign(Object.create(null), m, { default: m }) : { default: m }));
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/vanxone-database.e4.js");
  const { hasAccessToServer, VALID_SERVERS } = require("../../lib/ext/src/lib/vanxone-roles-cpanel.js");
  const timeHelper = __vxNs(require("../../lib/ext/src/lib/vanxone-time.js"));
  const DEFAULT_JEDA = 5 * 60 * 1000;
  
  const pluginConfig = {
    name: "cekjeda",
    alias: ["jedastatus", "statusjeda"],
    category: "panel",
    description: "Cek status jeda panel create",
    usage: ".cekjeda",
    example: ".cekjeda",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };
  
  function formatTime(ms) {
    if (ms <= 0) return "0 detik";
  
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
  
    if (hours > 0)
      return `${hours} jam ${minutes % 60} menit ${seconds % 60} detik`;
    if (minutes > 0) return `${minutes} menit ${seconds % 60} detik`;
    return `${seconds} detik`;
  }
  
  function handler(m, { sock }) {
    const hasAccess = VALID_SERVERS.some((server) =>
      hasAccessToServer(m.sender, server, m.isOwner),
    );
  
    if (!hasAccess && !m.isOwner) {
      return m.reply(`❌ *ɢᴀɢᴀʟ*\n\n> Kamu tidak memiliki akses ke CPanel!`);
    }
  
    const db = getDatabase();
    const jedaMs = db.setting("panelCreateJeda") ?? DEFAULT_JEDA;
    const lastUsed = db.setting("panelCreateLastUsed") || 0;
    const now = Date.now();
    const elapsed = now - lastUsed;
    const remaining = Math.max(0, jedaMs - elapsed);
  
    let status = "✅ *READY*";
    let statusDesc = "Bisa create panel sekarang!";
  
    if (jedaMs === 0) {
      status = "⚡ *NO JEDA*";
      statusDesc = "Jeda dinonaktifkan, bebas create!";
    } else if (remaining > 0) {
      status = "🕕 *COOLDOWN*";
      statusDesc = `Tunggu ${formatTime(remaining)} lagi`;
    }
  
    let text = `⏱️ *sᴛᴀᴛᴜs ᴊᴇᴅᴀ ᴘᴀɴᴇʟ*\n\n`;
    text += `╭┈┈⬡「 📊 *sᴛᴀᴛᴜs* 」\n`;
    text += `┃ ${status}\n`;
    text += `┃ ${statusDesc}\n`;
    text += `╰┈┈⬡\n\n`;
  
    text += `╭┈┈⬡「 ⚙️ *ᴋᴏɴꜰɪɢ* 」\n`;
    text += `┃ ◦ Jeda: *${jedaMs === 0 ? "OFF" : formatTime(jedaMs)}*\n`;
    text += `┃ ◦ Default: *5 menit*\n`;
  
    if (lastUsed > 0) {
      const lastUsedTime = timeHelper.fromTimestamp(lastUsed, "HH:mm:ss");
      text += `┃ ◦ Last create: *${lastUsedTime}*\n`;
    }
  
    if (remaining > 0) {
      text += `┃ ◦ Sisa: *${formatTime(remaining)}*\n`;
    }
  
    text += `╰┈┈⬡\n\n`;
  
    if (m.isOwner) {
      text += `> _Owner: gunakan \`${m.prefix}jedacreate\` untuk setting_`;
    }
  
    return m.reply(text);
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
