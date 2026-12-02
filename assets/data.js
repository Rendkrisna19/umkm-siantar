/* Data contoh (dummy) untuk canvas SI-UMKM BI Siantar.
   Bukan data resmi. Dibangkitkan deterministik agar tampilan konsisten. */
(function () {
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const KATEGORI = [
    { id: 'KUL', nama: 'Kuliner', warna: '#F08C3A', deskripsi: 'Makanan, minuman, dan olahan pangan siap saji maupun kemasan.' },
    { id: 'FES', nama: 'Fesyen', warna: '#D9548A', deskripsi: 'Busana, tenun, ulos, songket, dan aksesori.' },
    { id: 'KRI', nama: 'Kriya', warna: '#8B6CD1', deskripsi: 'Kerajinan tangan: anyaman, ukiran, gerabah, manik-manik.' },
    { id: 'PER', nama: 'Pertanian/Agribisnis', warna: '#3FA66B', deskripsi: 'Budidaya, olahan hasil kebun, perikanan, dan peternakan.' },
    { id: 'JAS', nama: 'Jasa', warna: '#2C9FC7', deskripsi: 'Bengkel, percetakan, laundry, salon, dan jasa lainnya.' },
    { id: 'DAG', nama: 'Perdagangan', warna: '#6B7F95', deskripsi: 'Toko kelontong, grosir, dan agen distribusi.' },
  ];

  const WILAYAH = [
    { id: 'PMS', nama: 'Kota Pematangsiantar', jenis: 'Kota', lat: 2.9595, lng: 99.0687, potensi: 74, sektor: 'Kuliner & Perdagangan',
      komoditas: ['Roti & kue kering', 'Kopi bubuk', 'Kacang tumpi', 'Ulos'],
      narasi: 'Kota jasa dan perdagangan di jalur lintas tengah Sumatera. Olahan pangan seperti roti dan kopi bubuk sudah dikenal sebagai oleh-oleh dan siap didorong ke kanal penjualan digital.',
      n: 40, w: { KUL: 45, FES: 12, KRI: 8, PER: 5, JAS: 15, DAG: 15 }, prog: 6 },
    { id: 'SML', nama: 'Kab. Simalungun', jenis: 'Kabupaten', lat: 2.78, lng: 98.98, potensi: 86, sektor: 'Pertanian/Agribisnis',
      komoditas: ['Kopi arabika', 'Teh', 'Jagung', 'Hiou (tenun Simalungun)'],
      narasi: 'Dataran tinggi dengan kebun kopi arabika dan teh. Kelompok tani sudah terbentuk, namun nilai tambah pascapanen dan akses pasar ekspor masih terbatas.',
      n: 45, w: { KUL: 25, FES: 10, KRI: 10, PER: 40, JAS: 5, DAG: 10 }, prog: 5 },
    { id: 'TBT', nama: 'Kota Tebing Tinggi', jenis: 'Kota', lat: 3.3285, lng: 99.1625, potensi: 62, sektor: 'Kuliner & Perdagangan',
      komoditas: ['Lemang', 'Kuliner khas', 'Grosir sembako'],
      narasi: 'Simpul perdagangan antara Medan dan Pematangsiantar. Kuliner khas seperti lemang ramai di jalur lintas dan cocok untuk penguatan kemasan dan merek.',
      n: 22, w: { KUL: 45, FES: 8, KRI: 5, PER: 5, JAS: 17, DAG: 20 }, prog: 3 },
    { id: 'SDB', nama: 'Kab. Serdang Bedagai', jenis: 'Kabupaten', lat: 3.4553, lng: 99.1427, potensi: 71, sektor: 'Pertanian & Perikanan',
      komoditas: ['Padi', 'Udang & ikan tambak', 'Kelapa sawit', 'Wisata pantai'],
      narasi: 'Lumbung padi dan tambak pesisir timur. Olahan hasil laut dan produk pendukung wisata pantai menjadi peluang UMKM baru.',
      n: 30, w: { KUL: 25, FES: 8, KRI: 10, PER: 37, JAS: 10, DAG: 10 }, prog: 3 },
    { id: 'BTB', nama: 'Kab. Batu Bara', jenis: 'Kabupaten', lat: 3.17, lng: 99.43, potensi: 69, sektor: 'Fesyen & Perikanan',
      komoditas: ['Tenun songket', 'Ikan asin', 'Kelapa'],
      narasi: 'Dikenal dengan tenun songket Batu Bara yang dikerjakan rumahan. Perajin butuh pendampingan desain, regenerasi penenun, dan akses pembeli di luar daerah.',
      n: 25, w: { KUL: 20, FES: 30, KRI: 12, PER: 23, JAS: 5, DAG: 10 }, prog: 2 },
    { id: 'ASH', nama: 'Kab. Asahan', jenis: 'Kabupaten', lat: 2.9846, lng: 99.6157, potensi: 80, sektor: 'Agribisnis',
      komoditas: ['Kelapa sawit', 'Karet', 'Olahan kerang', 'Perikanan'],
      narasi: 'Basis perkebunan sawit dan karet dengan pesisir yang kaya hasil laut. Hilirisasi olahan kerang dan ikan berpotensi menyerap tenaga kerja lokal.',
      n: 35, w: { KUL: 25, FES: 8, KRI: 7, PER: 35, JAS: 10, DAG: 15 }, prog: 4 },
    { id: 'TJB', nama: 'Kota Tanjungbalai', jenis: 'Kota', lat: 2.9667, lng: 99.8, potensi: 58, sektor: 'Perikanan & Perdagangan',
      komoditas: ['Ikan asin & terasi', 'Kerang', 'Perdagangan pelabuhan'],
      narasi: 'Kota pelabuhan dengan aktivitas perikanan tinggi. Standar higienitas dan kemasan produk olahan ikan masih menjadi pekerjaan rumah.',
      n: 18, w: { KUL: 35, FES: 5, KRI: 5, PER: 25, JAS: 10, DAG: 20 }, prog: 2 },
    { id: 'LBH', nama: 'Kab. Labuhanbatu', jenis: 'Kabupaten', lat: 2.1, lng: 99.83, potensi: 77, sektor: 'Agribisnis',
      komoditas: ['Kelapa sawit', 'Karet', 'Olahan pangan'],
      narasi: 'Sentra sawit dan karet di selatan wilayah kerja. Jumlah UMKM tumbuh cepat, tetapi program pendampingan yang menjangkau wilayah ini masih sedikit.',
      n: 25, w: { KUL: 30, FES: 7, KRI: 5, PER: 35, JAS: 8, DAG: 15 }, prog: 1 },
  ];

  const NAMA = {
    KUL: ['Dapur', 'Roti', 'Keripik', 'Kopi', 'Sambal', 'Lemang', 'Bolu', 'Kue', 'Mie Gomak', 'Ikan Asin'],
    FES: ['Konveksi', 'Butik', 'Tenun', 'Ulos', 'Songket', 'Jahit'],
    KRI: ['Anyaman', 'Ukiran', 'Kerajinan', 'Gerabah', 'Manik'],
    PER: ['Tani', 'Kebun Kopi', 'Olahan Jagung', 'Madu', 'Ternak', 'Tambak'],
    JAS: ['Laundry', 'Bengkel', 'Percetakan', 'Salon'],
    DAG: ['Toko', 'Grosir', 'Kios', 'Agen'],
  };
  const SUFFIX = ['Mak Ros', 'Horas', 'Siantar Jaya', 'Berkah', 'Rondang', 'Sehati', 'Nauli', 'Tiga Saudara', 'Rezeki', 'Martabe', 'Sinar', 'Pelita', 'Bunda', 'Sejahtera', 'Maju Bersama', 'Lestari', 'Mandiri', 'Harapan', 'Tondi', 'Saroha', 'Melati', 'Sumber Jaya'];
  const DEPAN = ['Rosdiana', 'Tigor', 'Marlina', 'Jhonson', 'Siti', 'Rahmat', 'Butet', 'Lamhot', 'Nurhayati', 'Fransiska', 'Hendra', 'Dewi', 'Poltak', 'Rina', 'Agus', 'Yanti', 'Sahat', 'Erni', 'Bonar', 'Maya', 'Ahmad', 'Lisbet', 'Darwin', 'Sri'];
  const MARGA = ['Sinaga', 'Purba', 'Saragih', 'Damanik', 'Simanjuntak', 'Siregar', 'Nasution', 'Sitorus', 'Tambunan', 'Manurung', 'Harahap', 'Girsang', 'Sipayung', 'Lubis', 'Hutapea', 'Pane', 'Rangkuti', 'Hasibuan'];
  const JALAN = ['Jl. Merdeka', 'Jl. Sutomo', 'Jl. Kartini', 'Jl. Sisingamangaraja', 'Jl. Diponegoro', 'Jl. Ahmad Yani', 'Jl. Imam Bonjol', 'Jl. Pattimura', 'Jl. Cokroaminoto', 'Jl. Gereja'];

  const JENIS_PROGRAM = [
    { id: 'QRIS', nama: 'Digitalisasi QRIS', judul: 'Pelatihan Pembayaran Digital QRIS' },
    { id: 'EKS', nama: 'Kurasi Ekspor', judul: 'Kurasi Produk Siap Ekspor' },
    { id: 'SAR', nama: 'Bantuan Sarana Prasarana', judul: 'Bantuan Sarana Produksi' },
    { id: 'KEU', nama: 'Literasi Keuangan (SIAPIK)', judul: 'Pelatihan Pencatatan Keuangan SIAPIK' },
    { id: 'HAL', nama: 'Sertifikasi Halal', judul: 'Pendampingan Sertifikasi Halal' },
    { id: 'ECM', nama: 'Onboarding E-Commerce', judul: 'Onboarding Marketplace' },
    { id: 'PAM', nama: 'Pameran & Promosi', judul: 'Pameran Karya Kreatif Daerah' },
  ];

  function skalaOf(omzet) { return omzet <= 2000 ? 'Mikro' : omzet <= 15000 ? 'Kecil' : 'Menengah'; }

  window.SKALA_OF = skalaOf;
  window.JENIS_PROGRAM = JENIS_PROGRAM;

  window.SEED = function () {
    const r = rng(20261202);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const int = (a, b) => Math.floor(r() * (b - a + 1)) + a;
    const wpick = (o) => { const e = Object.entries(o); let x = r() * e.reduce((s, [, v]) => s + v, 0); for (const [k, v] of e) { if ((x -= v) < 0) return k; } return e[0][0]; };
    const digits = (n) => Array.from({ length: n }, () => int(0, 9)).join('');
    const pad = (n, l) => String(n).padStart(l, '0');
    const date = (y1, y2) => { const t = new Date(y1, 0, 1).getTime() + r() * (new Date(y2, 9, 31).getTime() - new Date(y1, 0, 1).getTime()); return new Date(t).toISOString().slice(0, 10); };
    const nik = (wid) => ({ PMS: '1272', SML: '1208', TBT: '1274', SDB: '1218', BTB: '1219', ASH: '1209', TJB: '1273', LBH: '1210' }[wid] + digits(12));

    const umkm = [];
    const used = new Set();
    let no = 1;
    WILAYAH.forEach((w) => {
      for (let i = 0; i < w.n; i++) {
        const kat = wpick(w.w);
        let nama, guard = 0;
        do { nama = pick(NAMA[kat]) + ' ' + pick(SUFFIX); guard++; } while (used.has(nama) && guard < 20);
        used.add(nama);
        const x = r();
        const skala = x < 0.65 ? 'Mikro' : x < 0.92 ? 'Kecil' : 'Menengah';
        const omzet = skala === 'Mikro' ? int(6, 180) * 10 : skala === 'Kecil' ? int(21, 140) * 100 : int(155, 420) * 100;
        const tk = skala === 'Mikro' ? int(1, 4) : skala === 'Kecil' ? int(5, 19) : int(20, 80);
        const g1 = 0.78 + r() * 0.15, g2 = 0.8 + r() * 0.15;
        umkm.push({
          id: 'UMK-' + pad(no++, 4), nama, pemilik: pick(DEPAN) + ' ' + pick(MARGA), nik: nik(w.id), nib: '912' + digits(10),
          kategori: kat, wilayah: w.id, skala, omzet, tenagaKerja: tk, tahunBerdiri: int(2008, 2023),
          alamat: pick(JALAN) + ' No. ' + int(1, 220) + ', ' + w.nama.replace(/^(Kota|Kab\.) /, ''),
          hp: '08' + pick(['12', '13', '21', '52', '77', '81']) + digits(8),
          qris: r() < (skala === 'Mikro' ? 0.55 : skala === 'Kecil' ? 0.8 : 0.95),
          status: r() < 0.92 ? 'Aktif' : 'Nonaktif', bergabung: date(2021, 2026),
          riwayatOmzet: [{ th: 2024, v: Math.round(omzet * g1 * g2) }, { th: 2025, v: Math.round(omzet * g2) }, { th: 2026, v: omzet }],
        });
      }
    });

    const program = [];
    let pn = 1;
    WILAYAH.forEach((w) => {
      const pool = umkm.filter((u) => u.wilayah === w.id);
      for (let i = 0; i < w.prog; i++) {
        const j = pick(JENIS_PROGRAM);
        const batch = program.filter((p) => p.wilayah === w.id && p.jenis === j.id).length + 1;
        const mulai = date(2025, 2026 + (r() < 0.25 ? 1 : 0)).slice(0, 8) + pad(int(1, 27), 2);
        const d = new Date(mulai); d.setDate(d.getDate() + int(2, 45));
        const selesai = d.toISOString().slice(0, 10);
        const target = Math.min(int(12, 30), pool.length);
        const future = new Date(mulai) > new Date('2026-12-02');
        const n = future ? int(0, Math.floor(target * 0.4)) : int(Math.floor(target * 0.6), target);
        const peserta = [...pool].sort(() => r() - 0.5).slice(0, n).map((u) => u.id);
        program.push({
          id: 'PRG-' + pad(pn++, 3), nama: j.judul + ' ' + w.nama.replace(/^(Kota|Kab\.) /, '') + (batch > 1 ? ' Batch ' + batch : ''),
          jenis: j.id, wilayah: w.id, mulai, selesai, target, peserta,
          lokasi: pick(['Aula KPw BI Pematangsiantar', 'Balai Kota', 'Gedung Serbaguna Kabupaten', 'Hotel Siantar', 'Kantor Camat', 'Daring (Zoom)']),
          deskripsi: 'Kegiatan ' + j.nama.toLowerCase() + ' untuk UMKM binaan di ' + w.nama + '.',
        });
      }
    });
    // pastikan ada program yang sedang berjalan
    const run = program.find((p) => p.wilayah === 'SML');
    if (run) { run.mulai = '2026-11-24'; run.selesai = '2026-12-12'; }
    const run2 = program.find((p) => p.wilayah === 'PMS');
    if (run2) { run2.mulai = '2026-11-30'; run2.selesai = '2026-12-05'; }

    const ts = (d, h) => d + 'T' + h;
    const PJ = [
      ['Kopi Sidamanik Raya', 'Lisbet Saragih', 'PER', 'SML', 640, 3, 'Menunggu Verifikasi', '2026-11-29', { nib: 'NIB_Sidamanik.pdf', ktp: 'KTP_Lisbet.jpg', foto: 'produk_kopi.jpg' }],
      ['Songket Tanjung Tiram', 'Siti Aminah Lubis', 'FES', 'BTB', 380, 4, 'Menunggu Verifikasi', '2026-11-30', { nib: 'nib.pdf', ktp: 'ktp.jpg', foto: 'songket-1.jpg' }],
      ['Kerang Rebus Bagan Asahan', 'Darwin Hasibuan', 'KUL', 'ASH', 210, 2, 'Menunggu Verifikasi', '2026-12-01', { nib: null, ktp: 'ktp_darwin.png', foto: 'kerang.jpg' }],
      ['Bengkel Las Sahat', 'Sahat Sipayung', 'JAS', 'PMS', 2600, 6, 'Menunggu Verifikasi', '2026-12-01', { nib: 'NIB.pdf', ktp: 'KTP.pdf', foto: 'bengkel.jpg' }],
      ['Terasi Udang Teluk Nibung', 'Erni Rangkuti', 'KUL', 'TJB', 150, 2, 'Perlu Revisi', '2026-11-18', { nib: 'nib_terasi.pdf', ktp: 'ktp_erni.jpg', foto: null }],
      ['Madu Hutan Rantau', 'Bonar Hutapea', 'PER', 'LBH', 420, 3, 'Perlu Revisi', '2026-11-12', { nib: 'nib_madu.pdf', ktp: null, foto: 'madu.jpg' }],
      ['Lemang Batang Pak Ucok', 'Ahmad Nasution', 'KUL', 'TBT', 520, 3, 'Diterima', '2026-10-22', { nib: 'nib.pdf', ktp: 'ktp.jpg', foto: 'lemang.jpg' }],
      ['Anyaman Pandan Pantai Cermin', 'Sri Wahyuni', 'KRI', 'SDB', 96, 2, 'Diterima', '2026-10-15', { nib: 'nib.pdf', ktp: 'ktp.jpg', foto: 'anyaman.jpg' }],
      ['Grosir Pulsa Kisaran', 'Hendra Tambunan', 'DAG', 'ASH', 1800, 2, 'Ditolak', '2026-10-30', { nib: 'nib.pdf', ktp: 'ktp.jpg', foto: 'toko.jpg' }],
      ['Ulos Tenun Pardede', 'Rosdiana Sinaga', 'FES', 'PMS', 300, 3, 'Menunggu Verifikasi', '2026-11-27', { nib: 'NIB_ulos.pdf', ktp: 'KTP_ros.jpg', foto: 'ulos.jpg' }],
    ];
    const pengajuan = PJ.map((p, i) => {
      const [namaUsaha, pemilik, kategori, wilayah, omzet, tk, status, tgl, dokumen] = p;
      const reg = 'REG-' + tgl.slice(2, 4) + tgl.slice(5, 7) + '-' + pad(1040 + i * 7, 4);
      const riwayat = [{ status: 'Diajukan', tgl: ts(tgl, '10:12'), catatan: 'Formulir dikirim melalui portal publik.', oleh: 'Pemohon' }];
      let catatan = '';
      const next = new Date(tgl); next.setDate(next.getDate() + 3);
      const t2 = next.toISOString().slice(0, 10);
      if (status === 'Perlu Revisi') { catatan = !dokumen.foto ? 'Foto produk belum diunggah. Mohon unggah minimal 1 foto produk dengan kemasan.' : 'Foto KTP tidak terbaca. Mohon unggah ulang dengan pencahayaan yang cukup.'; riwayat.push({ status, tgl: ts(t2, '14:05'), catatan, oleh: 'Tim Verifikasi' }); }
      if (status === 'Diterima') { riwayat.push({ status, tgl: ts(t2, '09:40'), catatan: 'Dokumen lengkap. Data masuk ke Data Master UMKM.', oleh: 'Tim Verifikasi' }); }
      if (status === 'Ditolak') { catatan = 'Usaha berada di luar cakupan kategori pembinaan (penjualan pulsa/voucher).'; riwayat.push({ status, tgl: ts(t2, '11:20'), catatan, oleh: 'Tim Verifikasi' }); }
      return {
        reg, tanggal: ts(tgl, '10:12'), namaUsaha, pemilik, nik: nik(wilayah), nib: '912' + digits(10), kategori, wilayah, omzet, skala: skalaOf(omzet),
        tenagaKerja: tk, tahunBerdiri: int(2012, 2024), hp: '08' + pick(['12', '13', '52', '81']) + digits(8), email: '',
        alamat: pick(JALAN) + ' No. ' + int(1, 120), deskripsi: 'Produk utama dijual di pasar lokal dan pesanan melalui WhatsApp.',
        qris: r() < 0.4, dokumen, cek: { nib: status === 'Diterima', ktp: status === 'Diterima', foto: status === 'Diterima' }, catatan, status, riwayat, umkmId: null,
      };
    });

    // pengajuan diterima → masuk ke master
    pengajuan.filter((p) => p.status === 'Diterima').forEach((p) => {
      const id = 'UMK-' + pad(no++, 4);
      p.umkmId = id;
      umkm.push({ id, nama: p.namaUsaha, pemilik: p.pemilik, nik: p.nik, nib: p.nib, kategori: p.kategori, wilayah: p.wilayah, skala: p.skala, omzet: p.omzet, tenagaKerja: p.tenagaKerja, tahunBerdiri: p.tahunBerdiri, alamat: p.alamat, hp: p.hp, qris: p.qris, status: 'Aktif', bergabung: p.riwayat[1].tgl.slice(0, 10), riwayatOmzet: [{ th: 2026, v: p.omzet }] });
    });

    const users = [
      { id: 'U1', nama: 'Rahmawati Siregar', username: 'superadmin', password: 'admin123', role: 'Super Admin', wilayah: null, status: 'Aktif', lastLogin: '2026-12-01T08:12:00' },
      { id: 'U2', nama: 'Tigor Purba', username: 'admin.simalungun', password: 'admin123', role: 'Admin Wilayah', wilayah: 'SML', status: 'Aktif', lastLogin: '2026-11-30T15:40:00' },
      { id: 'U3', nama: 'Poltak Manurung', username: 'admin.siantar', password: 'admin123', role: 'Admin Wilayah', wilayah: 'PMS', status: 'Aktif', lastLogin: '2026-12-01T10:02:00' },
      { id: 'U4', nama: 'Nurhayati Nasution', username: 'admin.asahan', password: 'admin123', role: 'Admin Wilayah', wilayah: 'ASH', status: 'Aktif', lastLogin: '2026-11-28T09:15:00' },
      { id: 'U5', nama: 'Fransiska Sitorus', username: 'admin.labuhanbatu', password: 'admin123', role: 'Admin Wilayah', wilayah: 'LBH', status: 'Nonaktif', lastLogin: '2026-09-12T13:30:00' },
    ];

    return {
      v: 1,
      kategori: KATEGORI.map((k) => ({ ...k })),
      wilayah: WILAYAH.map(({ w, n, prog, ...rest }) => ({ ...rest, komoditas: [...rest.komoditas], diperbarui: '2026-10-01' })),
      umkm, program, pengajuan, users,
    };
  };
})();
