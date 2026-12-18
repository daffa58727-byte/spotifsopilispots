// .uimode — pilih tampilan bot: rich (kartu RICH HTML asli, tampil otomatis) atau text (Menu Button & balasan teks (mode Rich HTML dimatikan))
const uimode = require('../../lib/uimode')
const theme = require('../../lib/theme')
const { panel } = require('../../lib/uitext')

module.exports = {
  name: 'uimode',
  command: ['uimode', 'modetampilan', 'tampilanbot'],
  category: 'info',
  emoji: '🎛️',
  desc: 'Lihat / ganti tampilan bot: rich (kartu HTML) atau text',
  usage: 'rich | text',
  run: async ({ args, prefix, reply, isOwner }) => {
    const now = uimode.get()
    const sub = (args[0] || '').toLowerCase()

    if (!sub) {
      return reply(
        panel('MODE TAMPILAN', [
          {
            head: '🎛️ *SAAT INI*',
            lines: [
              `Mode: ${now.toUpperCase()}${uimode.isNative() ? ' (rich HTML asli, tanpa gambar)' : ''}`,
              `Tema kartu: ${theme.rich().emoji} ${theme.rich().name}`
            ]
          },
          {
            head: '📖 *PILIHAN*',
            lines: [
              `${prefix}uimode rich  — HANYA tampilkan Menu Rich HTML eksklusif (menu teks/button otomatis disembunyikan agar tidak double)`,
              `${prefix}uimode text  — Menu Button & balasan teks (mode Rich HTML dimatikan)`,
              `${prefix}tema  — ganti tema warna kartu (bawaan: The Daxx Life Crimson)`
            ],
            plain: true
          }
        ])
      )
    }

    if (!isOwner) return reply('Hanya owner yang boleh mengganti mode tampilan.')
    const m = uimode.set(sub)
    if (!m) return reply(`Pilihan tidak dikenal "${sub}". Pakai: ${prefix}uimode rich  atau  ${prefix}uimode text`)
    return reply(
      panel('MODE TAMPILAN DIUBAH', [
        { head: '✅ *AKTIF*', lines: [m === 'rich' ? 'RICH — kartu HTML asli, tampil otomatis' : 'TEXT — Menu Button & balasan teks (mode Rich HTML dimatikan)'] },
        { head: '💡 *LANGKAH*', lines: [`Ketik ${prefix}menu untuk melihat hasilnya`, 'Berlaku langsung, tanpa restart'] }
      ])
    )
  }
}
