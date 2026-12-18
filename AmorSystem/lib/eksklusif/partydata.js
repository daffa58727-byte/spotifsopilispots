'use strict'

const SPYFALL_LOCATIONS = [
  { place: 'Stasiun Kereta', roles: ['Masinis', 'Penjual Tiket', 'Penumpang', 'Satpam', 'Petugas Kebersihan', 'Pedagang Asongan'] },
  { place: 'Rumah Sakit', roles: ['Dokter Bedah', 'Perawat', 'Pasien', 'Apoteker', 'Resepsionis', 'Satpam IGD'] },
  { place: 'Pesawat Terbang', roles: ['Pilot', 'Pramugari', 'Penumpang VIP', 'Teknisi', 'Co-Pilot', 'Turis'] },
  { place: 'Pantai Bali', roles: ['Peselancar', 'Penjual Kelapa', 'Penjaga Pantai', 'Fotografer', 'Turis', 'Musisi Pantai'] },
  { place: 'Sekolah SMA', roles: ['Kepala Sekolah', 'Guru BK', 'Ketua OSIS', 'Penjaga Kantin', 'Murid Teladan', 'Satpam Gerbang'] },
  { place: 'Bioskop XXI', roles: ['Penjual Popcorn', 'Operator Proyektor', 'Penonton', 'Petugas Tiket', 'Kritikus Film', 'Manajer'] },
  { place: 'Kafe Kopi', roles: ['Barista', 'Kasir', 'Pelanggan WFC', 'Musisi Akustik', 'Pemilik Kafe', 'Kurir Ojol'] },
  { place: 'Kapal Pesiar', roles: ['Kapten Kapal', 'Koki Utama', 'Penumpang Sultan', 'Bartender', 'Musisi', 'Nahkoda'] }
]

const IMPOSTOR_PAIRS = [
  ['Kopi', 'Teh'], ['Kucing', 'Harimau'], ['Sepatu', 'Sandal'], ['Nasi Goreng', 'Mie Goreng'],
  ['Pantai', 'Kolam Renang'], ['Motor', 'Sepeda'], ['Gitar', 'Ukulele'], ['Hujan', 'Gerimis'],
  ['Bakso', 'Soto'], ['Laptop', 'Tablet'], ['Bioskop', 'Teater'], ['Bantal', 'Guling'],
  ['Es Krim', 'Yogurt'], ['Matahari', 'Bulan'], ['Komik', 'Novel']
]

const DEBAT_MOSI = [
  'Bubur ayam lebih enak DIADUK daripada TIDAK DIADUK!',
  'Kerja remote dari rumah lebih produktif daripada kerja di kantor.',
  'Lebih baik punya 1 teman sejati daripada 50 teman biasa.',
  'Bangun pagi jam 5 lebih sukses daripada orang yang produktif di malam hari.',
  'Nasi padang lebih nikmat dimakan pakai tangan langsung daripada pakai sendok.',
  'Liburan ke gunung jauh lebih seru daripada liburan ke pantai.',
  'AI akan lebih banyak membantu manusia daripada menggantikan pekerjaan.',
  'Uang bisa membeli kebahagiaan — setuju atau tidak?'
]

const MISI_RAHASIA = [
  'Sisipkan kata "pisang goreng" secara natural di chat grup dalam 10 menit ke depan tanpa dicurigai!',
  'Buat minimal 2 orang di grup membalas pesanmu dengan emoji tertawa (😂/🤣).',
  'Puji seseorang di grup secara tulus sampai dia membalas "makasih" atau "terima kasih".',
  'Ganti topik obrolan grup ke soal makanan favorit tanpa ketahuan sedang menjalankan misi.',
  'Kirim 1 pantun spontan di grup dan ajak minimal 1 teman membalas pantunmu!',
  'Tanyakan pertanyaan random ke grup sampai ada minimal 3 jawaban berbeda.'
]

const TOKOH_LIST = [
  { name: 'Ir. Soekarno', clues: ['Tokoh sejarah Indonesia', 'Presiden pertama RI', 'Proklamator Kemerdekaan 1945'] },
  { name: 'B.J. Habibie', clues: ['Ilmuwan & Presiden RI ke-3', 'Ahli dirgantara & pesawat terbang', 'Kisah cintanya difilmkan bersama Ainun'] },
  { name: 'Naruto Uzumaki', clues: ['Karakter anime ninja', 'Berasal dari Desa Konoha', 'Bercita-cita menjadi Hokage'] },
  { name: 'Monkey D. Luffy', clues: ['Karakter anime bajak laut', 'Memakai topi jerami ikonik', 'Kapten kru Topi Jerami di One Piece'] },
  { name: 'Cristiano Ronaldo', clues: ['Atlet olahraga dunia', 'Pemain sepak bola asal Portugal', 'Terkenal dengan selebrasi SIUUU'] },
  { name: 'R.A. Kartini', clues: ['Pahlawan Nasional Indonesia', 'Lahir di Jepara', 'Pelopor emansipasi wanita & buku Habis Gelap Terbitlah Terang'] },
  { name: 'Albert Einstein', clues: ['Ilmuwan fisika legendaris', 'Penemu teori relativitas', 'Terkenal dengan rumus E = mc²'] },
  { name: 'Tulus', clues: ['Penyanyi solo pria Indonesia', 'Lagunya hits: Hati-Hati di Jalan & Monokrom', 'Berasal dari Bukittinggi / Bandung'] }
]

const DETEKTIF_CASES = [
  {
    title: 'Kasus Hilangnya Kue Ulang Tahun di Kost',
    tkp: 'Kue ulang tahun di kulkas kost hilang tepat pukul 23.15 WIB. Ada 3 penghuni yang masih bangun: Andi, Bela, dan Ciko.',
    clues: [
      'Andi mengaku sedang mabar di kamar, tapi ada noda krim stroberi di gagang pintu kamar Ciko.',
      'Bela baru pulang pukul 23.30 WIB (terekam CCTV gerbang kost).',
      'Di tempat sampah kamar Ciko ditemukan sendok plastik berlumur cokelat.'
    ],
    culprit: 'Ciko',
    explain: 'Bela baru pulang jam 23.30, sedangkan bukti krim stroberi & sendok cokelat mengarah langsung ke Ciko!'
  },
  {
    title: 'Misteri Charger Sultan yang Raib',
    tkp: 'Charger 120W milik Raka hilang dari meja kelas saat jam istirahat. Tersangka: Dika, Fani, dan Gilang.',
    clues: [
      'Fani sedang di perpustakaan bersama 4 teman lainnya sepanjang istirahat.',
      'HP Dika baterainya 98% padahal pagi tadi tinggal 12%, dan dia tidak membawa powerbank.',
      'Gilang memakai HP dengan port Lightning, sedangkan charger Raka bertipe Type-C.'
    ],
    culprit: 'Dika',
    explain: 'Fani punya alibi kuat, port HP Gilang berbeda, dan baterai Dika melonjak drastis dari 12% ke 98%!'
  },
  {
    title: 'Kasus Surat Rahasia di Loker',
    tkp: 'Sebuah amplop misterius ditaruh di loker Ketua Kelas saat hujan deras. Tersangka: Hani, Iqbal, dan Jeni.',
    clues: [
      'Di depan loker terdapat jejak sepatu ukuran 43 yang basah oleh lumpur.',
      'Hani dan Jeni memakai sepatu ukuran 37 dan 38.',
      'Sepatu Iqbal terlihat masih basah dengan lumpur yang sama di rak kelas.'
    ],
    culprit: 'Iqbal',
    explain: 'Jejak sepatu ukuran 43 dan lumpur basah cocok persis dengan sepatu milik Iqbal!'
  }
]

const LIRIK_HITS = [
  ['Ku kira kita akan bersama, begitu banyak yang sama...', 'Hati-Hati di Jalan', 'Tulus'],
  ['Andai ku tahu kapan tiba ajalku, ku akan memohon Tuhan tolong panjangkan umurku...', 'Andai Ku Tahu', 'Ungu'],
  ['Di sini ku masih sendiri, merenungi hari-hari sepi...', 'Kangen', 'Dewa 19'],
  ['Bila nanti saatnya tlah tiba, ku ingin kau menjadi istriku...', 'Akad', 'Payung Teduh'],
  ['Tak pernah terbayang akan jadi seperti ini pada akhirnya...', 'Sial', 'Mahalini'],
  ['Kau begitu sempurna, di mataku kau begitu indah...', 'Sempurna', 'Andra and The Backbone'],
  ['Separuh aku dirimu, dengarlarah aku...', 'Separuh Aku', 'Noah'],
  ['Mungkin nanti kita kan bertemu lagi di satu titik...', 'Mungkin Nanti', 'Peterpan']
]

const KUIS_BANK = [
  ['Ibu kota Provinsi Kalimantan Timur adalah?', 'Samarinda'],
  ['Alat musik tradisional asal Nusa Tenggara Timur yang terbuat dari daun lontar adalah?', 'Sasando'],
  ['Siapakah pencipta lagu Indonesia Raya?', 'WR Supratman'],
  ['Danau vulkanik terbesar di Indonesia terletak di Sumatra Utara, bernama?', 'Danau Toba'],
  ['Mata uang resmi negara Jepang adalah?', 'Yen'],
  ['Hewan endemik purba yang hanya ada di NTT Indonesia adalah?', 'Komodo'],
  ['Gunung tertinggi di Indonesia (Papua) adalah?', 'Puncak Jaya'],
  ['Planet terdekat dengan Matahari adalah?', 'Merkurius']
]

const TANTANGAN_GRUP = [
  'Kirim foto minuman atau camilan yang lagi ada di dekatmu sekarang!',
  'Tulis 1 kata yang menggambarkan mood kamu hari ini tanpa menjelaskan alasannya.',
  'Sebutkan 1 lagu yang paling sering kamu putar minggu ini!',
  'Tulis ucapan semangat singkat untuk diri sendiri di akhir tahun ini.',
  'Share 1 rekomendasi film, anime, atau series terbaik versi kamu!'
]

const RESEP_KOST = {
  telur: [
    { name: 'Telur Orak-Arik Kecap Bawang', bahan: '2 telur, 2 bawang merah, kecap manis, cabai, garam', cara: 'Tumis irisan bawang & cabai, masukkan telur lalu orak-arik, tambahkan kecap & garam. Siap 5 menit!' },
    { name: 'Telur Dadar Krispi Ala Warteg', bahan: '2 telur, 1 sdm tepung terigu, daun bawang, penyedap', cara: 'Kocok telur + terigu + 2 sdm air + daun bawang, goreng di minyak panas agak banyak sampai renyah!' }
  ],
  mie: [
    { name: 'Mie Nyemek Spesial Kost', bahan: '1 mie instan, 1 telur, sawi/kol, saus sambal, kecap', cara: 'Tumis bawang, tuang air secukupnya, masukkan mie & bumbu + kecap + saus, masukkan telur saat kuah menyusut kental.' },
    { name: 'Omelet Mie (Martabak Mie)', bahan: '1 mie rebus tiriskan, 2 telur, bumbu mie', cara: 'Campur mie rebus + telur + bumbu, goreng bolak-balik di teflon sampai kecokelatan.' }
  ],
  tahu: [
    { name: 'Tahu Cabe Garam Renyah', bahan: '4 tahu potong dadu, tepung serbaguna, bawang putih cincang, cabai rawit', cara: 'Goreng tahu berbalut tepung hingga garing, lalu tumis sebentar bersama bawang putih & cabai cincang.' }
  ],
  tempe: [
    { name: 'Tempe Orek Manis Pedas', bahan: '1 papan tempe potong korek, kecap manis, bawang merah/putih, cabai', cara: 'Goreng tempe setengah kering, tumis bumbu lalu aduk bersama tempe dan kecap sampai meresap.' }
  ],
  ayam: [
    { name: 'Ayam Suwir Kemangi Simpel', bahan: 'Dada ayam rebus suwir, cabai, bawang, daun kemangi, kecap sedikit', cara: 'Tumis bumbu halus/iris, masukkan ayam suwir + sedikit air + garam gula, tutup dengan kemangi.' }
  ],
  sarden: [
    { name: 'Sarden Kaleng Tumis Pedas', bahan: '1 kaleng sarden, bawang merah/putih, cabai rawit, perasan jeruk nipis', cara: 'Tumis bawang & cabai hingga harum, tuang sarden, masak 4 menit lalu beri sedikit perasan jeruk nipis biar segar.' }
  ]
}

const MENU_MAKAN = {
  sarapan: ['Bubur Ayam Komplit', 'Nasi Uduk Telur Balado', 'Roti Bakar Cokelat Keju', 'Lontong Sayur', 'Nasi Kuning + Orek Tempe', 'Oatmeal Pisang Madu'],
  siang: ['Nasi Padang Rendang', 'Ayam Geprek Sambal Matah', 'Soto Ayam Lamongan', 'Bakso Urat Komplit', 'Mie Ayam Pangsit', 'Nasi Warteg Tongkol + Orek'],
  malam: ['Nasi Goreng Seafood', 'Sate Ayam Madura', 'Pecel Lele + Sambal Terasi', 'Martabak Telur', 'Mie Nyemek Telur', 'Tongseng Ayam'],
  cemilan: ['Pisang Goreng Keju', 'Martabak Manis Cokelat Kacang', 'Cireng Bumbu Rujak', 'Dimsum Mentai', 'Tahu Walik Krispi', 'Es Kopi Susu + Croissant'],
  hemat: ['Mie Instan + Telur Rebus', 'Nasi Telur Pontianak', 'Tahu Tempe Penyet', 'Nasi Kucing Angkringan', 'Bubur Kacang Hijau', 'Nasi Orek + Kerupuk']
}

const IDE_KADO = {
  teman: ['Tumbler Vacuum Stainless Custom', 'Tote Bag Kanvas Aesthetic', 'Voucher E-Wallet / Kopi', 'Lampu Tidur Proyektor Galaxy', 'Keychain / Figur Karakter Favorit'],
  pacar: ['Parfum Travel Size Wangi Lembut', 'Album Foto Polaroid Kenangan', 'Jam Tangan Minimalis', 'Sweater / Hoodie Couple', 'Buket Bunga + Surat Tulis Tangan'],
  ortu: ['Set Pijat Leher Elektrik', 'Kain Batik / Sajadah Premium', 'Madu Hutan Murni & Vitamin', 'Frame Foto Keluarga Ukuran Besar', 'Peralatan Masak / Teh Set Cantik'],
  wisuda: ['Buket Snack & Bunga Custom', 'Plakat Akrilik Nama + Gelar', 'Dompet Kulit Elegan', 'Pulpen Eksklusif Ukir Nama', 'Tas Kerja / Laptop Sleeve Keren']
}

module.exports = {
  SPYFALL_LOCATIONS, IMPOSTOR_PAIRS, DEBAT_MOSI, MISI_RAHASIA, TOKOH_LIST,
  DETEKTIF_CASES, LIRIK_HITS, KUIS_BANK, TANTANGAN_GRUP, RESEP_KOST, MENU_MAKAN, IDE_KADO
}
