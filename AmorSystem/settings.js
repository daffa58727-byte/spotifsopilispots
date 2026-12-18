/*
 ┌──────────────────────────────────────────────────────────────┐
 │  SETTINGS — satu-satunya file pengaturan bot (gaya global.*) │
 │  ⚠️  Jangan kirim/screenshot file ini: berisi kunci rahasia.  │
 └──────────────────────────────────────────────────────────────┘
*/

//================= IDENTITAS =================\\
global.botname = 'Amor Md'                // nama bot
global.ownername = 'Amor Md'          // nama owner
global.ownernumber = '6281234567890'        // nomor owner utama (tanpa + / spasi) -> tampil di .owner, dipakai .report, dll
global.owner = ['6281234567890']                         // owner TAMBAHAN, mis. ['62812xxxxxxx'] (atau pakai .addowner / .claimowner)
global.prefix = '.'
global.sessionName = 'session'          // nama folder sesi login (jangan diubah kalau bot sudah login)
global.pairingNumber = ''                // nomor WA bot untuk pairing code, contoh '628123456789' (kosong = ditanya di console, cuma kalau belum login)
global.packname = 'Amor Md'         // nama pack stiker
global.author = 'Amor Md'           // author stiker
global.footer = 'By Amor Md'
global.menuPromo = ''  // teks paling bawah di semua menu (kosongkan '' untuk mematikan)

//================= MENU & TAMPILAN =================\\
global.thumbnail = './media/thumbnail.jpg'                   // FOTO THUMBNAIL BOT (menu, preview, kartu): link https://... ATAU path file lokal, mis. './media/thumbnail.jpg'. Kosong = gambar bawaan Amor Md. Ganti lewat chat: .ubah thumb
global.thumbnailRotate = false             // true = otomatis gonta-ganti 5 banner Amor Md di media/thumbnails/
global.menuFakeDoc = true                 // true = setiap menu tampil sebagai Fake Document (preview foto + ukuran palsu 999TB)
global.fakeDocSize = 999000000000000      // ukuran palsu Fake Document (999000000000000 = 999 TB; file asli cuma ~250 KB)
global.fakeDocName = 'Amor Md'
global.menuThumbPool = 'single'              // pool random khusus .menu & kategori: 'all' (5 banner + 10 foto) | 'banners' (5 banner) | 'fakedocs' (10 foto)
global.allCmdFakeDoc = true               // true = Fake Document 999TB wajib muncul di SEMUA command kecuali fakeDocExclude
global.fakeDocExclude = ['hidetag', 'h', 'ht', 'htpremium', 'hidetagpremium', 'htprem', 'jpmht', 'jpmhidetag', 'tag']
global.thumbnailGif = false              // GIF THUMBNAIL: true = menu memakai GIF/video di bawah | false = hanya foto (GIF mati)
global.thumbnailvid = ''
                                         // sumber GIF: link .mp4 ATAU path lokal, mis. './media/thumbnail.mp4'. Link mati -> otomatis hanya foto
global.music = ''   // voice note setelah menu ('' = nonaktif)
//================= MENU: ANIMASI LOADING + AUDIO =================\\
// Alur .menu / .allmenu: "Loading ." -> "Loading .." -> "Loading ..." -> "Loading Complete ✓" (pesan di-EDIT) -> menu asli -> audio.
// Perubahan di sini langsung berlaku setelah bot di-restart.
global.menuLoading = true               // true = animasi loading sebelum menu | false = langsung menu
global.menuLoadingDelay = 500           // jeda tiap frame animasi (milidetik)
global.menuWithAudio = false             // true = kirim audio tepat di bawah menu | false = menu saja
global.menuAudio = './media/menu.mp3'   // path lokal ATAU link https://... (file lokal tidak ada -> otomatis pakai global.music di bawah)
global.menuAudioPtt = false             // true = audio dikirim sebagai voice note | false = audio biasa
global.menuCommands = ['menu', 'help', 'allmenu', 'eksklusif', 'fiturbaru']   // perintah yang memakai alur ini
global.menuFlowMainOnly = true          // true = hanya .menu/.allmenu polos (pilih kategori lewat tombol tidak mengulang animasi & audio)

global.channel = ''     // jid channel untuk label "Diteruskan" ('' = nonaktif)
global.channeln = 'Amor Md'
global.richMode = true                  // pesan bertombol/carousel. false = teks biasa
global.richHints = true                 // petunjuk "balas pesan ini dengan angka" di kartu bertombol
global.uiMode = 'text'                  // TAMPILAN: 'rich' = kartu RICH HTML asli, tampil otomatis (bawaan) | 'text' = balasan teks biasa. Ganti kapan saja lewat chat: .uimode rich / .uimode text
global.uiCopy = 'auto'                  // tombol Salin di mode rich: 'auto' (hasil berisi data) | 'all' (semua balasan) | 'off'
global.uiPlain = []                     // perintah yang tetap teks biasa, mis. ['ai', 'hash']
global.uiBotJid = '867051314767696@bot' // JID bot untuk pesan rich (sama seperti di ytPlayer)
global.uiTheme = 'crimson'
global.uiQuote = 'off'                // TEMA KARTU RICH: 'crimson' (Gelap Default) | 'scarlet' (Terang) | 'bloodmoon' | 'amber' | 'emerald' | 'cobalt' | 'violet' | 'graphite'. Ganti: .tema rich <nama>
global.richNative = true                 // true = rich HTML ASLI (bukan gambar), bawaan. false = matikan paksa rich HTML (balasan jadi teks biasa)
global.richAutoRender = true            // true = kartu rich langsung tampil tanpa tombol "Unduh" (edit-bypass otomatis). false = perilaku lama
global.uiMenuBanner = true             // true = banner foto di atas kartu menu rich (memakai assets/daxx-banner.jpg atau thumbnail lokal)
global.uiNavButtons = false             // true = tampilkan lagi tombol native "Tap Here!" di bawah kartu menu
global.uiTapLink = false                // true = tap perintah di kartu membuka chat bot dengan perintah terisi (wa.me)

//================= KONTAK =================\\
global.ig = ''
global.tele = 'Amor Md'
global.saluran = 'https://whatsapp.com/channel/0029Vb8DlrE35fLwAiFSQ52r'
global.wagc = ''
// Auto join Saluran & Grup resmi dikunci (lib/autojoin.js dijaga lib/integrity.js), tidak ada pengaturannya di sini.

//================= GRUP =================\\
global.antilink = { maxWarn: 3 }        // setelah N peringatan pelanggar dikeluarkan (0 = hanya hapus + peringatan)
global.warnLimit = 3                    // batas .warn / antibadword sebelum dikeluarkan (bot harus admin)

//================= DOWNLOADER =================\\
global.downloader = {
  maxMB: 80,            // batas ukuran file
  maxImages: 10,        // batas foto/slide per permintaan
  ytQuality: '720',     // 360 / 480 / 720 / 1080
  cobalt: { url: '', apiKey: '' },   // opsional (instance cobalt milikmu)
  scriptmind: true,     // YouTube lewat scriptmind.co
  ytultra: true,        // YouTube lewat ytultra.com
  cobaltPool: true,     // cobalt komunitas (instances.cobalt.best)
  scrapers: true,       // TikTok (mobile API, snaptik) & Instagram (savefromins, instaloadr)
  ytdlp: {
    path: '',           // kosong = otomatis
    cookies: '',        // path cookies.txt (atau kirim lewat .ytcookies)
    proxy: '',          // contoh 'http://user:pass@host:port' (atau .ytdlp proxy)
    autoInstall: true,
    maxMinutes: 30
  }
}

//================= API KEY OPSIONAL (fitur hasil porting The Daxx Life) =================\\
global.apiKeys = { kyzz: 'kyzz87061175', azbry: '', siputzx: '' }   // kyzz WAJIB untuk: .brat(black/green/pink/gojo/v2/vermeil/vid*) .qc .ssweb .twitstalk. azbry = .spotifydl (jika API-nya minta kunci)
// ---- API key tambahan untuk fitur hasil porting "plugin_baruuu" (kosongkan = fitur terkait menjawab 'butuh apikey') ----
Object.assign(global.apiKeys, {
  neoxr: 'wva249cmayitsulf0nqevf',     // api.neoxr.eu   -> .attp2 .emojimix .smeme-animated .text2img3 (dan .attp/.emojitoimage/.linesticker dll)
  cuki: '',      // opsional (default bawaan 'cuki-x') -> .gita .wormgpt .starboy .watercolortext .caribug .sendngl
  covenant: '',  // .melolo (isi kalau penyedia API meminta kunci)
  firefly: '',   // firefly.maiku.my.id -> .text2img .npmstalk .ytstalk
  obscura: '',   // api.obscuraworks.org -> .nikparser
  groq: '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',      // console.groq.com (gratis) -> .transkrip
  vercel: '',    // token Vercel -> .deploy (owner)
  shoppanel: 'sk_live_f2bf413384ed6a217da3ed7b870e19370182f0d632dccc00'  // reseller API panel -> .produkpanel .belipanel .cekpay dst. (kategori panel)
})
//================= APIKEY - ISI DISINI =================\\
// Semua apikey fitur dikumpulkan di sini (TIDAK ada lagi apikey yang ditanam di dalam fitur). Isi di antara tanda kutip, simpan, lalu restart bot.
// Kosong = fitur terkait membalas "butuh apikey" (tidak crash). Cara dapat apikey ada di komentar tiap baris.
global.lolkey = '65663da894ff86ca7fdd8b3a'      // LoLHuman  -> daftar di https://api.lolhuman.xyz , login, apikey ada di halaman Dashboard (free tier harian). Dipakai: .superhero .stikerwa .kannabrat .ohno .meme2 .meme3 .pacarsertifikat .facedetector
global.btc = ''         // BetaBotz  -> daftar di https://api.betabotz.eu.org , apikey muncul di dashboard setelah login (format btz-xxxx). Dipakai fitur hasil port yang memanggil api.betabotz
global.xyro = ''        // Xyroinee  -> daftar di https://api.xyroinee.xyz , apikey ada di menu Profile/Dashboard. Dipakai fitur hasil port yang memanggil api.xyroinee
global.neoxrkey = 'wva249cmayitsulf0nqevf'  // Neoxr API -> daftar di https://api.neoxr.eu , apikey ada di dashboard. Dipakai: .attp2 .emojimix .getmusik .carimusik .pixiv .bingimage .jadwalbola dll (sekitar 90 fitur)
global.cukikey = 'cuki-x'      // Cuki API  -> https://api.cuki.biz.id (kunci publik 'cuki-x' sudah cukup; boleh diganti kunci pribadi). Dipakai: .pin .pap .lahelu .susutaro .hotline dll
global.anabotkey = 'freeApikey' // Anabot    -> https://anabot.my.id (kunci publik 'freeApikey'; kunci premium dibeli dari pemilik API). Dipakai: .ringtone .izen dan downloader cadangan
global.theresavkey = 'JpLZ3'   // Theresav  -> https://api.theresav.biz.id , minta kunci ke pemilik API. Dipakai: .bratcewek2 .animebrat2 .animebrat3
global.miftahkey = 'miftah'    // Miftahganzz -> https://api.miftahganzz.my.id (kunci publik). Dipakai: scraper downloader Twitter cadangan
global.fgsikey = ''     // FGSI      -> https://fgsi.dpdns.org , daftar lalu ambil apikey (format fgsiapi-xxxx). Dipakai: .sora2 dll
global.albykey = ''     // Alby API  -> https://albyoffc.my.id , daftar lalu ambil apikey (format albymd-xxxx). Dipakai: .suppbypass
global.xrinakey = ''    // Xrina     -> https://apiii-xrina.vercel.app , minta kunci ke pemilik API. Dipakai: .rch (react channel)
global.fireflykey = ''  // Firefly   -> https://firefly.maiku.my.id , daftar lalu ambil apikey. Dipakai: .pinvid .text2img .npmstalk .ytstalk
global.aquakey = 'SK-wmKywW4bb47ib9K8w37rhuw'     // Free-RestAPI (Aqua) -> https://free-restapi.biz.id , daftar lalu ambil apikey. Dipakai: .ai-models .kimi-vision .talkingphoto .age-detection .gpt2image
global.geminikey = 'AQ.Ab8RN6Ibl0uRvS5ijViprP258v5zwCMIklcGzLXiJPpQXUcIPQ'   // Google Gemini -> https://aistudio.google.com/apikey (gratis, klik "Create API key"). Dipakai: vision/nanobanana, .aiagent, fitur AI gambar
global.groqkey = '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'     // Groq      -> https://console.groq.com/keys (gratis). Dipakai: .transkrip dan .aiagent
global.jasaotpkey = ''  // JasaOTP   -> https://jasaotp.id , daftar lalu ambil apikey di menu API. Dipakai: layanan nomor OTP (.nokos versi JasaOTP)
global.fishkey = ''     // Fish Audio -> https://fish.audio , menu API Keys. Dipakai: suara AI (voice karakter)
global.youtubekey = ''  // YouTube Data API v3 -> https://console.cloud.google.com (aktifkan YouTube Data API v3 lalu buat API key). Dipakai: pencarian YouTube resmi
global.topmediakey = 'dac23a9006fc4039ae6aac98ae7c7b46' // TopMedia -> kunci layanan topmedia (scraper media). Ganti kalau pemilik layanan memberi kunci baru
global.loaderkey = 'dfcb6d76f2f6a9894gjkege8a4ab232222'  // loader.to/savenow -> https://loader.to , daftar lalu ambil apikey. Dipakai: .ytmp3 .ytmp4
global.pitucodekey = '7C0dEefbfc1'  // PituCode  -> https://api.pitucode.com , dipakai: .ceknamadana (cek nama e-wallet)

Object.assign(global.apiKeys, {
  lolhuman: global.lolkey, betabotz: global.btc, xyroinee: global.xyro,
  neoxr: global.neoxrkey || global.apiKeys.neoxr || '', cuki: global.cukikey, anabot: global.anabotkey, theresav: global.theresavkey,
  miftah: global.miftahkey, fgsi: global.fgsikey, alby: global.albykey, xrina: global.xrinakey,
  firefly: global.fireflykey || global.apiKeys.firefly || '', aqua: global.aquakey, gemini: global.geminikey,
  groq: global.groqkey || global.apiKeys.groq || '', jasaotp: global.jasaotpkey, fishaudio: global.fishkey, youtube: global.youtubekey,
  topmedia: global.topmediakey, loaderto: global.loaderkey, pitucode: global.pitucodekey
})

global.APIs = {                         // alamat dasar API (dipakai plugin baru). Ganti kalau alamat penyedia API berubah
  kyzz: 'https://api.kyzzz.xyz',
  siputzx: 'https://api.siputzx.my.id',
  azbry: 'https://api.azbry.com',
  deline: 'https://api.deline.web.id'   // .bratcewek
}

//================= PLUGIN BARU (hasil port 'plugin baru') =================\\
global.ghTokens = ''                    // token GitHub (classic, scope: gist + repo) -> .gist .upgh/.url/.cdn .ubah
global.userGh = ''                      // username GitHub pemilik token (repo CDN: cdn1..cdn5 dibuat otomatis)
global.tgToken = '9130034756:AAFLnSB5HFW_6aGCAYul70W9Ofb29ehnW4U'                     // token bot Telegram (dari @BotFather) -> .sticketele
global.fotoreply = './media/thumbnail.jpg'                  // foto untuk reply palsu (kosong = pakai global.thumbnail). Ganti lewat .ubah reply
// global.downloader.loaderKey = ''     // opsional: apikey savenow/loader.to untuk .ytmp3/.ytmp4 (kosong = kunci bawaan)

//================= PAYMENT GATEWAY (AutoOrder QRIS) =================\\
// Docs: https://auto-order.alxzyy.my.id/docs  -> pembayaran QRIS otomatis (order toko, topup saldo bot, premium)
global.autoorder = {
  apiKey: 'AOC-32B4A15AFEB7511213E8CBD112D2A82A8403BE533F047184',  // X-API-Key dari dashboard AutoOrder (kosong = fitur QRIS otomatis mati)
  baseUrl: 'https://auto-order.alxzyy.my.id/api/v2',
  minTopup: 1000,        // minimal topup saldo bot (Rp). Batas API: 300
  maxTopup: 1000000,     // maksimal sekali bayar (Rp). Batas API: 10.000.000
  topupRate: 1,          // 1 Rp = N saldo bot (money). Contoh 10 -> bayar Rp1.000 dapat 10.000 money
  maxPending: 3,         // maksimal tagihan QRIS yang belum dibayar per user
  premium: { 7: 5000, 30: 15000 },  // paket premium otomatis: { hari: harga Rp }. Kosongkan {} untuk mematikan .premqris
  storageKey: '',        // key Storage (ak_live_...) bila beda dari apiKey; kosong = pakai apiKey
  nokos: true,           // jual nomor virtual OTP (.nokos). Harga dipotong dari saldo bot pembeli, modal dari saldo AutoOrder milikmu
  nokosMarkup: { percent: 10, flat: 0 }   // untung: harga jual = (harga API x (1+percent/100)) + flat, lalu x topupRate jadi saldo bot
}

//================= PANEL PTERODACTYL MULTI-SERVER (v1-v5) =================\\
// Dipakai fitur: cadminv1..v5, listserverv1..v5, delserverv1..v5, serverinfov1..v5, listadminv1..v5, deladminv1..v5, gcseller, rolemanager
// Kosongkan domain/apikey server yang tidak dipakai. ownerPanels/sellers = nomor (tanpa +) yang boleh mengelola panel.
global.pterodactyl = {
  ownerPanels: [],
  sellers: [],
  server1: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server2: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server3: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server4: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server5: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 }
}

//================= VPS DIGITALOCEAN (.createvps, .listvps, .cekvps, .delvps) =================\\
global.digitalocean = {
  token: '',             // API token DigitalOcean (kosong = fitur VPS nonaktif)
  region: 'sgp1',
  ownerPanels: [],
  sellers: []
}

//================= SMM / SUNTIK SOSMED (.smmorder, .smmservices, .smmstatus) =================\\
global.alipshop = { baseUrl: '', apiKey: '' }   // kosong = fitur SMM menampilkan peringatan belum diatur

//================= AI (.ai) =================\\
global.ai = {
  provider: 'openai',   // 'openai' (kompatibel OpenAI/OpenRouter/Groq) atau 'anthropic' (Claude resmi)
  url: 'https://api.openai.com/v1/chat/completions',
  apiKey: '',           // ISI DI SINI. Kosong = pakai layanan gratis (Pollinations)
  model: 'gpt-4o-mini', // untuk anthropic mis. 'claude-sonnet-5-5'
  free: { url: 'https://gen.pollinations.ai/v1/chat/completions', model: 'openai' },
  system: 'Kamu adalah Amor Md, asisten WhatsApp yang ramah dan membantu. Jawab singkat, jelas, dan dalam bahasa yang dipakai pengguna.'
}

//================= LAIN-LAIN =================\\
global.weather = { name: 'Jakarta, Indonesia', lat: -6.2088, lon: 106.8456 }

//================= PESAN BOT =================\\
global.mess = {
  error: {
    fitur: '⚠️ Terjadi kendala saat memproses perintah ini. Silakan coba lagi atau kirim tiket lewat *.report <keluhan>* (Owner: 6281234567890).'
  },
  only: {
    group: '👥 Perintah ini hanya dapat digunakan di dalam *Grup WhatsApp*.',
    owner: '👑 Akses terbatas! Perintah ini khusus untuk *Owner Amor Md*.',
    admin: '🛡️ Perintah ini hanya bisa dijalankan oleh *Admin Grup*.',
    badmin: '🤖 Jadikan *Amor Md* sebagai *Admin Grup* terlebih dahulu untuk memakai fitur ini.'
  }
}
