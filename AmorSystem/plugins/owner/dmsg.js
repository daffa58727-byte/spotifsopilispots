// owner/dmsg — satu file: metadata + kode fitur (gabungan dari engine2/plugins/owner/dmsg.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "dmsg"
  ],
  "category": "owner",
  "owner": true,
  "group": true,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur dmsg (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/dmsg", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/dmsg.js'
  const __vxExports = {};
  /**
   * Dmsg
   * Sources: https://whatsapp.com/channel/0029Vb7JOvhEwEjnQgO8Ui3d (RennZSync)
   * Type Plugin ESM
   * 
   * The Daxx Life
   * deleting other people's messages without the admin role
  */
  
  
  const { delay } = require("@whiskeysockets/baileys");
  
  const handler = async (m, {
    conn
  }) => {
    if (!m.quoted) {
      return m.reply('Reply pesan yang ingin diproses.');
    }
  
    try {
      const chatId = m.chat;
      const stanzaId = m.quoted.id; //target stanza
  
      const tempId = await conn.relayMessage(
        chatId, {
          groupStatusMessageV2: {
            message: {
              extendedTextMessage: {
                text: '',
                contextInfo: {
                  isGroupStatus: true,
                },
              },
            },
          },
        }, {}
      );
  
      const tempId2 = await conn.relayMessage(
        chatId, {
          protocolMessage: {
            key: {
              jid: chatId,
              fromMe: false,
              id: tempId,
            },
            type: 14,
            editedMessage: {
              extendedTextMessage: {
                text: '\0',
                contextInfo: {
                  isGroupStatus: false,
                },
              },
            },
          },
        }, {
          messageId: stanzaId,
        }
      );
  
      await delay(100);
  
      await Promise.allSettled([
        conn.sendMessage(chatId, {
          delete: {
            remoteJid: chatId,
            id: tempId,
            fromMe: false,
          },
        }),
        conn.sendMessage(chatId, {
          delete: {
            remoteJid: chatId,
            id: tempId2,
            fromMe: true,
          },
        }),
      ]);
    } catch (e) {
      console.error('[dmsg]', e);
      await m.reply('Error: ' + (e?.message || e));
    }
  };
  
  handler.help = ['dmsg'];
  handler.tags = ['owner'];
  handler.command = /^dmsg$/i;
  handler.owner = true;
  handler.group = true;
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
