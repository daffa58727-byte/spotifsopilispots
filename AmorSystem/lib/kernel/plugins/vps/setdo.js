// .setdo <token>        -> simpan token DigitalOcean milikmu sendiri (chat pribadi)
// .setdo                -> lihat status      .setdo hapus -> hapus token milikmu
// .setdo global <token> -> (owner) ubah token bawaan di config.js
import { applyConfigChanges } from '../../lib/core/file.js'
import { getOwn, setOwn, delOwn, resolve, mask, secretGuard, wipeMessage } from '../../lib/core/usercreds.js'

let handler = async (m, { sock, text, prefix, command, reply, sender, isOwner }) => {
    const args = String(text || '').trim().split(/\s+/).filter(Boolean)
    const cmd = `${prefix}${command}`

    if (!args.length) {
        const own = getOwn(sender, 'digitalocean')
        const now = resolve('digitalocean')
        const sumber = now.source === 'user' ? 'token milikmu' : now.source === 'config' ? 'bawaan bot (config.js)' : 'belum ada'
        return reply(
            `☾ *DIGITALOCEAN TOKEN*\n\n` +
            `• Token kamu : \`${own ? mask(own.token) : 'belum diset'}\`\n` +
            `• Yang dipakai : ${sumber}\n\n` +
            `Simpan: *${cmd} <token>*\nHapus : *${cmd} hapus*\n` +
            `_Lakukan di chat pribadi. VPS dibuat di akun DigitalOcean milikmu (biaya ditanggung akunmu)._`
        )
    }

    if (/^(hapus|delete|del|reset)$/i.test(args[0])) {
        return reply(delOwn(sender, 'digitalocean') ? '🗑️ Token DigitalOcean milikmu dihapus.' : 'Kamu belum menyimpan token DigitalOcean.')
    }

    if (/^(global|config)$/i.test(args[0])) {
        if (!isOwner) return reply(global.mess?.owner || 'Khusus owner.')
        if (!args[1]) return reply(`Contoh: *${cmd} global <token>*`)
        if (!(await secretGuard(sock, m, reply, prefix))) return
        global.kdigitalocean = { ...(global.kdigitalocean || {}), token: args[1] }
        const saved = applyConfigChanges([{ op: 'nested', path: 'digitalocean.token', value: args[1] }]).ok
        await wipeMessage(sock, m)
        return reply(saved ? '✅ Token DigitalOcean bawaan (config.js) diperbarui.' : '✅ Token bawaan aktif di memory, tetapi gagal menyimpan ke config.js.')
    }

    if (!(await secretGuard(sock, m, reply, prefix))) return
    const token = args[0]
    if (token.length < 20 || !/^[\w-]+$/.test(token)) return reply('Token tidak terlihat valid. Buat token (Read & Write) di cloud.digitalocean.com/account/api/tokens')
    const st = setOwn(sender, 'digitalocean', { token })
    await wipeMessage(sock, m)
    return reply(`✅ *Token DigitalOcean ${st === 'diganti' ? 'diganti dengan yang baru' : 'tersimpan'}* dan dipakai untuk akunmu saja. Tidak perlu set ulang lagi.

Coba: ${prefix}listvps
_Pesan berisi token sudah coba dihapus; kalau masih ada, hapus manual._`)
}

handler.command = ['setdo']
handler.help = ['setdo <token>']
handler.tags = ['vps']

export default handler
