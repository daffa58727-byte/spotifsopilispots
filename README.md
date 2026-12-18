# ✨ Amor Md — Multi-Device WhatsApp Bot

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.0.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Baileys](https://img.shields.io/badge/Baileys-Multi--Device-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)
![Architecture](https://img.shields.io/badge/Arsitektur-CommonJS%20Modular-blue?style=for-the-badge)
![Plugins](https://img.shields.io/badge/Plugins-3.800%2B%20File%20%7C%2039%20Kategori-ff4d8d?style=for-the-badge)

**Amor Md** adalah bot WhatsApp Multi-Device berbasis **Node.js (CommonJS)** dengan arsitektur terstruktur (`AmorSystem/`), login Pairing Code tanpa scan QR, tampilan UI estetik (`> `) + Fake Document Menu, auto-installer dependency bawaan (`bootstrap.js`), serta fitur media dan utilitas tingkat lanjut.

---

## 🌟 Fitur Unggulan (Highlight)

### 🎬 1. Lyrics Motion 60 FPS (`.lyricsmotion` / `.lmotion`)
Membuat video animasi lirik bergaya kode neon (*Neon VS Code Cinema*, `720×1280`, **60 FPS**) yang sinkron otomatis dengan lagu.
* **Multi-Source Synced Lyrics:** Penguncian metadata resmi via **iTunes Search API** → **LRCLIB Exact** → **NetEase Cloud Music** agar lirik presisi dan bebas cover/remix.
* **Reply Audio Tanpa Judul:** Cukup reply pesan audio/VN lalu ketik `.lmotion 0:17 1:22`. Bot otomatis mengenali judul lagu menggunakan **Native Shazam Acoustic Fingerprinter** (multi-window tengah lagu + verifikasi durasi) dan fallback AudD.
* **Live Progress Real-Time:** Pesan status diperbarui langsung di WhatsApp (`10%` → `100%` → `Sedang memproses untuk mengirimkan video...` → `Selesai`).
* **Visual & Audio Sinematik:** Efek neon glow, depth-of-field blur, circular spotlight, pemanjangan vokal otomatis mengikuti durasi nada, serta animasi intro & outro zoom-out dengan audio fade-out.

### 🔊 2. Audio Sticker Fast Encode (`.saudio`)
Mengubah video langsung, reply video, atau **link TikTok (maks. 25 detik)** menjadi animated audio sticker bersuara.
* Mendukung mode **Fit** (transparan tanpa border hitam) dan **`crop` / `1:1`** (kotak penuh).
* Mendukung custom EXIF pack & author (`.saudio crop <link> Pack|Author`).
* Proses **3x–4x lebih cepat** karena konversi WebP, ekstraksi audio Opus, dan upload ke server WhatsApp berjalan paralel.

### 🎵 3. Smart Music & Media Downloader (`.play`, `.ytmp3`, `.ytmp4`, `.tt`, `.spotify`)
* **Smart Filter Original vs Varian di `.play`:** Otomatis memilih audio studio resmi (`- Topic` / `VEVO` / `Official Audio`) saat mencari judul biasa, dan otomatis *bypass* filter saat mencari DJ, breakbeat, koplo, cover, atau remix — audio selalu 100% cocok dengan video yang ditampilkan.
* **Multi-Engine Fallback & Local Cache:** Mendukung `loader.to`, `ytultra`, `cobalt`, REST API cadangan, hingga `yt-dlp`, plus cache lokal untuk pemutaran ulang instan.
* **Downloader Lengkap:** YouTube, TikTok (termasuk `.ttsearch` & toggle auto-download TikTok), Spotify, Instagram, Facebook, X/Twitter, SoundCloud, Xiaohongshu, dan All-in-One (`.aio`).

### 🔓 4. Bypass Shortlink & Safelink (`.bypass` / `.bp`)
* Bypass berbagai link shortener dan safelink secara instan melalui integrasi **zapi.ink** (mendukung input link langsung maupun reply pesan berisi URL).

### 🎨 5. Group Management & Tema Chat Grup (`.temagc`)
* **Ganti Tema Grup (`.temagc`):** Ubah warna solid (`#hex` atau 14 preset warna), pasang wallpaper grup dari foto/dokumen/URL, atau `.temagc reset` langsung dari bot (khusus admin & owner).
* **Proteksi & Utilitas Grup:** Anti-link, anti-spam, anti-toxic, welcome/goodbye, hidetag, absen, intro, list sider, serta kontrol mode bot per grup.

### 🔄 6. Auto-Update Script dari GitHub (`.updatesc`)
* Memperbarui seluruh sistem bot langsung dari repository GitHub lewat WhatsApp (`.updatesc` atau `.updatesc restart`).
* **Aman Tanpa Setting Ulang:** File `AmorSystem/settings.js`, `.env`, folder `database/`, `session/`, dan `node_modules/` otomatis dilindungi agar tidak tertimpa.

---

## 📂 Kategori Fitur Lengkap (39 Kategori • 3.800+ Plugin)

| Kategori | Jumlah Plugin | Contoh Fitur Utama |
| :--- | :---: | :--- |
| **🛠️ Tools & Utilitas** | 532 | Bypass URL (`.bypass`), Shazam/WhatMusic, AFK, Notes, Reminder, Kalkulator, QR, Shortlink, PDF/Doc Tools |
| **⚔️ RPG & Ekonomi** | 498 | Adventure, Mining, Fishing, Dungeon, Inventory, Shop, Bank, Pasangan, Clan, Leaderboard |
| **🎮 Mini Games** | 437 | Family 100, Werewolf, Tebak Gambar/Lagu/Lirik/Kata/Bendera, Cak Lontong, Akinator, Blackjack, Tetris, Tic-Tac-Toe |
| **👑 Owner & Sistem** | 381 | Auto-Update (`.updatesc`), Mode Self/Public, Add/Del Owner, Eval/Exec, Backup, Maintenance, Whitelist GC |
| **🎉 Fun & Cek** | 347 | Truth/Dare, Bucin, Cek Khodam/Baper/Cocok, Primbon, Ramalan, Quote, Affirmation |
| **👥 Group & Broadcast** | 225 | Tema Grup (`.temagc`), Antilink, Antispam, Welcome/Goodbye, Absen, AutoJPM, Pushkontak, Hidetag |
| **🎨 Maker, Image & Sticker** | 379 | Lyrics Motion 60 FPS (`.lmotion`), Audio Sticker (`.saudio`), Brat/Bratvid, Ephoto, TextPro, QC, RemoveBG, Upscale |
| **🤖 Artificial Intelligence** | 174 | Multi-Model AI Chat (GPT, Gemini, Claude, Auto-AI), AI Image Generator, AI Rewriter, Voice AI |
| **🔍 Search & Stalker** | 163 | YouTube Search (`.yts`), TikTok Search (`.ttsearch`), Spotify Search, Pinterest, Wikipedia, IG/TT/FF/ML/Discord Stalk |
| **📥 Downloader** | 116 | `.play`, `.ytmp3`, `.ytmp4`, `.tt`, `.spotify`, `.ig`, `.fb`, `.aio`, SoundCloud, Alight Motion |
| **⭐ Fitur Eksklusif & Rich UI** | 162 | Catatan Harian (BBM, Tidur, Belanja, Tugas, Habit, Wishlist, Hutang, Jadwal), Interactive Rich Mini-Apps |
| **🏪 Store, Panel & VPS** | 111 | Auto-Order, Auto-Pay, Nokos OTP, Pterodactyl CPanel/AutoPanel Manager, VPS DigitalOcean/Linode Control |
| **⛩️ Anime & Asupan** | 87 | Anime Info/Search, Komik, Auto-Anime Update, Waifu, Random Aesthetic/Asupan |
| **ℹ️ Info, Channel & Islam** | 122 | Allmenu, Info Gempa, Jadwal Sholat, Al-Qur'an Audio/Surah, Asmaul Husna, Kelola Saluran WhatsApp |
| **🎧 Audio, Video & Lainnya** | 47 | Audio 8D, Bass Boost, Nightcore, Converter, Video FX, Berita Game (MLBB/FF) |

---

## 🗂️ Struktur Direktori

Struktur root dibuat serapi mungkin — seluruh inti bot disatukan di dalam folder `AmorSystem/`:

```text
.
├── index.js           # Entry point utama (mengarahkan proses ke AmorSystem/bot.js)
├── package.json       # Daftar dependency & script start (`node index.js`)
├── README.md          # Dokumentasi lengkap fitur & instalasi
├── .gitignore         # Mengecualikan node_modules, session, dan cache
└── AmorSystem/
    ├── bot.js         # Core runner & plugin loader
    ├── settings.js    # Konfigurasi nama bot, nomor owner, apikey, panel, dll.
    ├── config.js      # Loader konfigurasi otomatis dari settings.js
    ├── plugins/       # 3.800+ plugin terorganisir dalam 39 kategori
    ├── lib/           # Core library, bootstrap auto-install, UI formatter, Baileys compat
    ├── database/      # Database JSON lokal (aman saat .updatesc)
    ├── assets/        # Banner, font, dan aset lokal
    └── bin/           # Cookies & utilitas pendukung
```

---

## 🚀 Cara Instalasi

### Persyaratan Sistem
* **Node.js** versi `20.0.0` atau lebih baru
* **Git** & **FFmpeg** (untuk fitur `.lmotion`, `.saudio`, dan konversi media)
* RAM minimal **1 GB** (disarankan 2 GB+ jika sering merender `.lmotion` 60 FPS)

### Opsi 1: Instalasi Otomatis via Script Loader (Direkomendasikan)
Cukup upload file **`loader.js`** ke panel/VPS/Termux (untuk panel Pterodactyl yang startup-nya `node index.js`, ubah namanya menjadi `index.js`), lalu jalankan:

```bash
node loader.js
```

Loader akan otomatis meng-clone seluruh isi repository ini, menyalin file ke direktori utama, **menghapus dirinya sendiri**, memasang dependency yang kurang, dan langsung menyalakan bot tanpa perlu restart.

### Opsi 2: Instalasi Manual
```bash
git clone --depth 1 https://github.com/daffa58727-byte/spotifsopilispots.git
cd spotifsopilispots
npm install --legacy-peer-deps
npm start
```

---

## ⚙️ Konfigurasi Awal

Buka file **`AmorSystem/settings.js`** dan sesuaikan data kamu sebelum menjalankan bot:

```js
global.botname = 'Amor Md'
global.ownername = 'Nama Owner'
global.ownernumber = '628xxxxxxxxxx' // Nomor owner utama tanpa tanda + atau spasi
global.owner = ['628xxxxxxxxxx']     // Daftar nomor owner tambahan
global.pairingNumber = ''            // Kosongkan agar ditanya di terminal saat start
```

Saat pertama kali dijalankan dengan `npm start`, masukkan nomor WhatsApp bot (awalan `628...`) di terminal untuk mendapatkan **Pairing Code** 8 digit, lalu tautkan di menu *Perangkat Tertaut* WhatsApp.

---

## 🔄 Cara Update Script

Owner cukup mengirim perintah berikut langsung di chat WhatsApp:

```text
.updatesc
```
atau untuk langsung restart otomatis (cocok untuk Panel Pterodactyl / PM2):
```text
.updatesc restart
```

> Seluruh pengaturan di `AmorSystem/settings.js`, data di `AmorSystem/database/`, dan sesi login WhatsApp di `session/` tetap aman dan tidak akan terhapus.

---

## 📄 Kredit & Lisensi

Dikembangkan & dikurasi untuk proyek **Amor Md** menggunakan `@daxxcloud/baileys` dan ekosistem open-source Node.js. Gunakan secara bijak dan patuhi ketentuan layanan WhatsApp.
