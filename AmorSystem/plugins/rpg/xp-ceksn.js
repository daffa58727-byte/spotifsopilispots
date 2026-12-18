// economy/xp-ceksn — satu file: metadata + kode fitur (gabungan dari engine2/plugins/economy/xp-ceksn.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "ceksn"
  ],
  "category": "rpg",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur ceksn (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/economy").split('\\').join('/')
module.exports = __vx.plugin("economy/xp-ceksn", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/xp-ceksn.js'
  const __vxExports = {};
  const { createHash } = require("crypto");
  
  let handler = async function (m) {
  	let sn = createHash('md5').update(m.sender).digest('hex');
  	m.reply(`*SN:* ${sn}`);
  };
  
  handler.help = ['ceksn'];
  handler.tags = ['xp'];
  handler.command = /^(ceksn)$/i;
  handler.register = true;
  const __vxDefault = handler;
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
