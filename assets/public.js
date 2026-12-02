/* Halaman eksternal: sebaran UMKM, potensi wilayah, pengajuan mitra, cek status. */
'use strict';

/* ---------- Dashboard & peta sebaran ---------- */
function pubData() {
  const f = UI.pub;
  const wl = DB.wilayah.filter((w) => !f.kom || w.komoditas.includes(f.kom));
  const ids = new Set(wl.map((w) => w.id));
  const um = DB.umkm.filter((u) => u.status === 'Aktif' && ids.has(u.wilayah) && (!f.kat || u.kategori === f.kat));
  return { wl, um };
}

function pubDashboard() {
  const f = UI.pub;
  const { wl, um } = pubData();
  const allKom = [...new Set(DB.wilayah.flatMap((w) => w.komoditas))].sort();
  const per = wl.map((w) => {
    const list = um.filter((u) => u.wilayah === w.id);
    const byK = {}; list.forEach((u) => (byK[u.kategori] = (byK[u.kategori] || 0) + 1));
    const top = Object.entries(byK).sort((a, b) => b[1] - a[1])[0];
    return { w, n: list.length, top: top ? top[0] : null };
  }).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...per.map((x) => x.n));
  const qris = um.filter((u) => u.qris).length;
  const mikro = um.filter((u) => u.skala === 'Mikro').length;

  return `
  <div class="flex flex-wrap items-end gap-4 justify-between mb-5">
    <div>
      <p class="text-[11px] font-bold uppercase tracking-[.16em] text-ocean">Wilayah kerja KPw BI Pematangsiantar</p>
      <h1 class="page-title mt-1 !text-2xl">Sebaran UMKM Binaan</h1>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      ${seg([['', 'Semua'], ...DB.kategori.map((k) => [k.id, k.nama.split('/')[0]])], f.kat, 'App.pubKat')}
      ${selectEl([['', 'Semua potensi unggulan'], ...allKom.map((k) => [k, k])], f.kom, 'App.pubKom', '!w-56 !h-10 rounded-full')}
    </div>
  </div>

  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
    ${[
      ['UMKM terdata', num(um.length), f.kat ? K(f.kat).nama : 'semua kategori', 'store'],
      ['Wilayah kerja', wl.length, f.kom ? 'unggul: ' + f.kom : '8 kota/kabupaten', 'map-pin'],
      ['Sudah memakai QRIS', pct(qris, um.length) + '%', num(qris) + ' usaha', 'qr-code'],
      ['Skala mikro', pct(mikro, um.length) + '%', num(mikro) + ' usaha', 'layers'],
    ].map(([l, v, s, i]) => `<div class="card p-4 flex items-start justify-between gap-3">
      <div><p class="kpi-label">${l}</p><p class="kpi-value">${v}</p><p class="mt-1.5 text-[12px] text-slate-500 truncate">${esc(s)}</p></div>
      <span class="grid place-items-center w-9 h-9 rounded-xl bg-[#E6F4FA] text-ocean shrink-0">${icon(i, 'w-[18px] h-[18px]')}</span></div>`).join('')}
  </div>

  <div class="grid lg:grid-cols-3 gap-4 mb-4">
    <div class="card lg:col-span-2 overflow-hidden">
      <div class="flex items-center justify-between px-5 py-4"><h2 class="card-title">Peta sebaran</h2><span class="text-[11px] text-slate-500">Ukuran titik = jumlah UMKM · klik untuk detail</span></div>
      <div id="map" class="h-[380px] lg:h-[420px] border-t border-line"></div>
    </div>
    <div class="card p-5">
      <h2 class="card-title">Peringkat wilayah</h2>
      <ol class="mt-4 space-y-3">${per.map((x, i) => `
        <li>
          <div class="flex items-center gap-2.5 text-[13px]">
            <span class="grid place-items-center w-6 h-6 rounded-full ${i < 3 ? 'bg-ocean text-white' : 'bg-[#E6F4FA] text-ocean'} text-[11px] font-bold">${i + 1}</span>
            <span class="flex-1 font-semibold text-navy truncate">${esc(x.w.nama)}</span>
            <span class="font-extrabold text-navy tabular-nums">${x.n}</span>
          </div>
          <div class="ml-[34px] mt-1.5 h-1.5 rounded-full bg-[#E6F4FA]"><div class="h-1.5 rounded-full bg-sky" style="width:${(x.n / max) * 100}%"></div></div>
        </li>`).join('') || '<li class="text-sm text-slate-400">Tidak ada wilayah yang cocok.</li>'}</ol>
    </div>
  </div>

  <div class="grid lg:grid-cols-3 gap-4 mb-4">
    <div class="card p-5 lg:col-span-2"><h2 class="card-title">Komposisi kategori per wilayah</h2><div class="mt-4 h-[280px]"><canvas id="ch-pub-stack"></canvas></div></div>
    <div class="card p-5"><h2 class="card-title">Porsi kategori</h2><div class="mt-4 h-[280px]"><canvas id="ch-pub-donut"></canvas></div></div>
  </div>

  <div class="card overflow-hidden mb-6">
    <div class="overflow-x-auto"><table class="tbl">
      <thead><tr><th>#</th><th>Wilayah kerja</th><th>UMKM</th><th>Kategori dominan</th><th>Potensi unggulan</th><th></th></tr></thead>
      <tbody>${per.map((x, i) => `<tr>
        <td class="text-slate-400">${i + 1}</td>
        <td><div class="font-semibold text-navy">${esc(x.w.nama)}</div><div class="text-[11px] text-slate-400">${esc(x.w.sektor)}</div></td>
        <td class="font-bold text-navy tabular-nums">${x.n}</td>
        <td>${x.top ? katTag(x.top) : '—'}</td>
        <td><div class="flex flex-wrap gap-1">${x.w.komoditas.map((k) => `<span class="chip">${esc(k)}</span>`).join('')}</div></td>
        <td class="text-right"><a href="#/publik/potensi" onclick="UI.pot.q='${esc(wShort(x.w.id))}'" class="wlink text-[12px] whitespace-nowrap">Lihat potensi</a></td>
      </tr>`).join('') || emptyRow(6, 'Tidak ada data untuk filter ini.')}</tbody>
    </table></div>
  </div>

  <div class="rounded-2xl bg-navy text-white p-6 lg:p-7 flex flex-wrap items-center gap-5 justify-between">
    <div>
      <h3 class="text-lg font-extrabold">Punya usaha di wilayah kerja kami?</h3>
      <p class="text-sm text-white/70 mt-1">Ajukan diri sebagai UMKM mitra. Status pengajuan bisa dipantau sendiri dengan nomor registrasi.</p>
    </div>
    <div class="flex gap-2">
      <a href="#/publik/daftar" class="btn bg-white text-navy hover:bg-ice">${icon('file-plus-2')}Ajukan mitra</a>
      <a href="#/publik/status" class="btn ring-1 ring-white/25 text-white hover:bg-white/10">${icon('search-check')}Cek status</a>
    </div>
  </div>`;
}

function afterPubDashboard() {
  const { wl, um } = pubData();
  if (window.L && $('#map')) {
    MAP = L.map('map', { scrollWheelZoom: false, zoomControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(MAP);
    const pts = [];
    DB.wilayah.forEach((w) => {
      const active = wl.includes(w);
      const list = um.filter((u) => u.wilayah === w.id);
      const n = active ? list.length : 0;
      const size = Math.round(26 + Math.sqrt(n) * 4.2);
      const ic = L.divIcon({ className: '', html: `<div class="pin ${active ? '' : 'dim'}" style="width:${size}px;height:${size}px">${active ? n : '·'}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
      const byK = DB.kategori.map((k) => [k, list.filter((u) => u.kategori === k.id).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
      L.marker([w.lat, w.lng], { icon: ic }).addTo(MAP).bindPopup(`
        <div style="min-width:210px">
          <div style="font-weight:800;color:#1B365D;font-size:13px">${esc(w.nama)}</div>
          <div style="font-size:11px;color:#64748B;margin-top:2px">${esc(w.sektor)}</div>
          <div style="margin-top:8px;font-size:22px;font-weight:800;color:#005A9C">${n} <span style="font-size:11px;color:#64748B;font-weight:600">UMKM</span></div>
          <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">${byK.map(([k, c]) => `<span class="tag" style="background:${k.warna}">${esc(k.nama.split('/')[0])} ${c}</span>`).join('')}</div>
          <div style="margin-top:8px;font-size:11px;color:#334155"><b>Unggulan:</b> ${w.komoditas.map(esc).join(', ')}</div>
        </div>`);
      pts.push([w.lat, w.lng]);
    });
    MAP.fitBounds(pts, { padding: [36, 36] });
  }

  const labels = wl.map((w) => wShort(w.id));
  const kats = UI.pub.kat ? DB.kategori.filter((k) => k.id === UI.pub.kat) : DB.kategori;
  mkChart('ch-pub-stack', {
    type: 'bar',
    data: { labels, datasets: kats.map((k) => ({ label: k.nama, data: wl.map((w) => um.filter((u) => u.wilayah === w.id && u.kategori === k.id).length), backgroundColor: k.warna, borderRadius: 3, maxBarThickness: 34 })) },
    options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid: GRID, ticks: { precision: 0 } } } },
  });
  const counts = DB.kategori.map((k) => um.filter((u) => u.kategori === k.id).length);
  mkChart('ch-pub-donut', {
    type: 'doughnut',
    data: { labels: DB.kategori.map((k) => k.nama), datasets: [{ data: counts, backgroundColor: DB.kategori.map((k) => k.warna), borderColor: '#fff', borderWidth: 2 }] },
    options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom' } } },
  });
}

/* ---------- Direktori potensi wilayah ---------- */
function pubPotensi() {
  const q = UI.pot.q.toLowerCase();
  const list = DB.wilayah.filter((w) => !q || [w.nama, w.sektor, ...w.komoditas].join(' ').toLowerCase().includes(q));
  return `
  <div class="flex flex-wrap items-end gap-4 justify-between mb-5">
    <div>
      <p class="text-[11px] font-bold uppercase tracking-[.16em] text-ocean">Direktori</p>
      <h1 class="page-title mt-1 !text-2xl">Potensi Wilayah</h1>
      <p class="text-sm text-slate-500 mt-1 max-w-xl">Komoditas dan sektor unggulan di tiap wilayah kerja, untuk investor, pembeli, dan masyarakat.</p>
    </div>
    ${searchBox(UI.pot.q, 'App.potQ', 'Cari wilayah atau komoditas…')}
  </div>
  <div id="pot-grid" class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">${potCards(list)}</div>`;
}
function potCards(list) {
  if (!list.length) return `<div class="card p-10 text-center text-slate-400 md:col-span-2 xl:col-span-3">Tidak ada wilayah dengan kata kunci itu.</div>`;
  return list.map((w) => {
    const um = DB.umkm.filter((u) => u.wilayah === w.id && u.status === 'Aktif');
    const byK = DB.kategori.map((k) => [k, um.filter((u) => u.kategori === k.id).length]).sort((a, b) => b[1] - a[1]);
    const prg = DB.program.filter((p) => p.wilayah === w.id).length;
    return `<article class="card overflow-hidden flex flex-col">
      <div class="bg-navy text-white px-5 py-4 flex items-start justify-between gap-3">
        <div><span class="text-[10px] font-bold uppercase tracking-wider text-ice">${esc(w.jenis)}</span><h3 class="text-[15px] font-extrabold mt-0.5">${esc(w.nama)}</h3><p class="text-[12px] text-white/65 mt-0.5">${esc(w.sektor)}</p></div>
        <div class="text-right"><div class="text-[10px] font-bold uppercase tracking-wider text-white/55">Indeks potensi</div><div class="text-2xl font-extrabold text-sky tabular-nums">${w.potensi}</div></div>
      </div>
      <div class="p-5 flex-1 flex flex-col">
        <div class="flex flex-wrap gap-1.5">${w.komoditas.map((k) => `<span class="chip">${esc(k)}</span>`).join('')}</div>
        <p class="mt-3 text-[13px] leading-relaxed text-slate-600 flex-1">${esc(w.narasi)}</p>
        <div class="mt-4 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-xl bg-canvas py-2.5"><div class="text-lg font-extrabold text-navy">${um.length}</div><div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">UMKM</div></div>
          <div class="rounded-xl bg-canvas py-2.5"><div class="text-lg font-extrabold text-navy">${prg}</div><div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Program BI</div></div>
          <div class="rounded-xl bg-canvas py-2.5 px-1"><div class="text-[12px] font-extrabold mt-1 truncate" style="color:${byK[0][0].warna}">${esc(byK[0][0].nama.split('/')[0])}</div><div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1.5">Dominan</div></div>
        </div>
        <div class="mt-3 flex h-2 rounded-full overflow-hidden">${byK.filter((x) => x[1]).map(([k, c]) => `<span title="${esc(k.nama)}: ${c}" style="width:${pct(c, um.length)}%;background:${k.warna}"></span>`).join('')}</div>
      </div>
    </article>`;
  }).join('');
}

/* ---------- Form pengajuan mitra ---------- */
const STEPS = ['Data pemilik', 'Profil usaha', 'Skala usaha', 'Dokumen'];
let FORM_STEP = 1;

function pubDaftar() {
  FORM_STEP = 1;
  const optW = DB.wilayah.map((w) => `<option value="${w.id}">${esc(w.nama)}</option>`).join('');
  const optK = DB.kategori.map((k) => `<option value="${k.id}">${esc(k.nama)}</option>`).join('');
  const file = (name, label, hint, req = true) => `
    <label class="flex items-center gap-3 rounded-xl border border-dashed border-sky bg-[#F5FBFE] p-3.5 cursor-pointer hover:border-ocean">
      <span class="grid place-items-center w-10 h-10 rounded-lg bg-white text-ocean ring-1 ring-line shrink-0">${icon('upload', 'w-[18px] h-[18px]')}</span>
      <span class="flex-1 min-w-0"><span class="block text-[13px] font-semibold text-navy">${label}${req ? ' <span class="text-[#E0524B]">*</span>' : ''}</span><span data-fname="${name}" class="block text-[12px] text-slate-500 truncate">${hint}</span></span>
      <span class="btn btn-sm btn-ghost">Pilih file</span>
      <input type="file" name="${name}" class="sr-only" accept=".pdf,.jpg,.jpeg,.png" ${req ? 'required' : ''} onchange="App.fileName(this)">
    </label>`;
  return `
  <div class="mb-5">
    <p class="text-[11px] font-bold uppercase tracking-[.16em] text-ocean">Formulir daring</p>
    <h1 class="page-title mt-1 !text-2xl">Pengajuan UMKM Mitra</h1>
  </div>
  <div class="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
    <div id="daftar-card" class="card">
      <div id="stepper" class="px-6 pt-6">${stepper()}</div>
      <form id="f-daftar" class="p-6 pt-5" onsubmit="return App.submitDaftar(event)" novalidate>
        <fieldset data-step="1" class="grid sm:grid-cols-2 gap-4">
          <label class="sm:col-span-2"><span class="lbl">Nama lengkap pemilik *</span><input name="pemilik" class="input mt-1.5" required minlength="3"></label>
          <label><span class="lbl">NIK (16 digit) *</span><input name="nik" class="input mt-1.5" required inputmode="numeric" pattern="\\d{16}" maxlength="16" placeholder="1272xxxxxxxxxxxx"></label>
          <label><span class="lbl">No. HP / WhatsApp *</span><input name="hp" class="input mt-1.5" required inputmode="tel" pattern="08\\d{8,12}" placeholder="08xxxxxxxxxx"></label>
          <label class="sm:col-span-2"><span class="lbl">Email</span><input name="email" type="email" class="input mt-1.5" placeholder="opsional"></label>
          <label class="sm:col-span-2"><span class="lbl">Alamat domisili *</span><textarea name="alamatPemilik" rows="2" class="input mt-1.5" required></textarea></label>
        </fieldset>
        <fieldset data-step="2" hidden class="grid sm:grid-cols-2 gap-4">
          <label class="sm:col-span-2"><span class="lbl">Nama usaha *</span><input name="namaUsaha" class="input mt-1.5" required minlength="3"></label>
          <label><span class="lbl">Kategori UMKM *</span><select name="kategori" class="input mt-1.5" required><option value="">Pilih kategori</option>${optK}</select></label>
          <label><span class="lbl">Wilayah kerja *</span><select name="wilayah" class="input mt-1.5" required><option value="">Pilih kota/kabupaten</option>${optW}</select></label>
          <label><span class="lbl">Tahun berdiri *</span><input name="tahunBerdiri" type="number" min="1950" max="2026" class="input mt-1.5" required></label>
          <label><span class="lbl">Sudah menerima QRIS?</span><select name="qris" class="input mt-1.5"><option value="0">Belum</option><option value="1">Sudah</option></select></label>
          <label class="sm:col-span-2"><span class="lbl">Alamat usaha *</span><input name="alamat" class="input mt-1.5" required></label>
          <label class="sm:col-span-2"><span class="lbl">Produk / layanan utama *</span><textarea name="deskripsi" rows="3" class="input mt-1.5" required placeholder="Contoh: keripik ubi kemasan 250 gr, dijual di toko oleh-oleh dan pesanan WhatsApp."></textarea></label>
        </fieldset>
        <fieldset data-step="3" hidden class="grid sm:grid-cols-2 gap-4">
          <label><span class="lbl">Omzet per tahun (juta rupiah) *</span><input name="omzet" type="number" min="1" class="input mt-1.5" required oninput="App.skalaHint(this.value)"></label>
          <label><span class="lbl">Jumlah tenaga kerja *</span><input name="tenagaKerja" type="number" min="1" class="input mt-1.5" required></label>
          <label class="sm:col-span-2"><span class="lbl">Nomor Induk Berusaha (NIB) *</span><input name="nib" class="input mt-1.5" required inputmode="numeric" pattern="\\d{13}" maxlength="13" placeholder="13 digit dari OSS"></label>
          <div class="sm:col-span-2 rounded-xl bg-canvas p-4">
            <div class="flex items-center justify-between gap-3"><span class="lbl">Perkiraan skala usaha</span><span id="skala-hint" class="chip">Isi omzet</span></div>
            <p class="mt-2 text-[12px] text-slate-500">Mengacu PP 7/2021: mikro s.d. Rp2 M, kecil Rp2–15 M, menengah Rp15–50 M per tahun.</p>
          </div>
        </fieldset>
        <fieldset data-step="4" hidden class="space-y-3">
          ${file('nib', 'Dokumen NIB', 'PDF/JPG/PNG, maks. 2 MB')}
          ${file('ktp', 'KTP pemilik', 'Foto jelas, tidak terpotong')}
          ${file('foto', 'Foto produk', 'Produk dengan kemasan')}
          <label class="flex items-start gap-2.5 pt-2 text-[13px] text-slate-600"><input type="checkbox" name="setuju" required class="mt-0.5 w-4 h-4 accent-[#005A9C]">Saya menyatakan data yang diisi benar dan bersedia diverifikasi oleh petugas Bank Indonesia.</label>
        </fieldset>
        <div class="mt-6 pt-5 border-t border-line flex items-center justify-between gap-2">
          <button type="button" id="btn-prev" class="btn btn-ghost invisible" onclick="App.step(-1)">${icon('arrow-left')}Kembali</button>
          <span class="text-[12px] text-slate-400" id="step-label">Langkah 1 dari 4</span>
          <button type="button" id="btn-next" class="btn btn-primary" onclick="App.step(1)">Lanjut${icon('arrow-right')}</button>
          <button type="submit" id="btn-submit" class="btn btn-success hidden">${icon('send')}Kirim pengajuan</button>
        </div>
      </form>
    </div>
    <aside class="space-y-4">
      <div class="card p-5">
        <h3 class="card-title">Alur pengajuan</h3>
        <ol class="mt-4 space-y-4">${[
          ['Kirim formulir', 'Anda menerima nomor registrasi.'],
          ['Verifikasi dokumen', 'Petugas memeriksa NIB, KTP, dan foto produk (± 3 hari kerja).'],
          ['Revisi bila perlu', 'Catatan perbaikan muncul di halaman Cek Status.'],
          ['Keputusan', 'Usaha yang diterima masuk ke daftar UMKM binaan.'],
        ].map(([t, d], i) => `<li class="flex gap-3"><span class="grid place-items-center w-6 h-6 rounded-full bg-ocean text-white text-[11px] font-bold shrink-0">${i + 1}</span><span><span class="block text-[13px] font-semibold text-navy">${t}</span><span class="block text-[12px] text-slate-500 mt-0.5">${d}</span></span></li>`).join('')}</ol>
      </div>
      <div class="card p-5">
        <h3 class="card-title">Siapkan dokumen</h3>
        <ul class="mt-3 space-y-2 text-[13px] text-slate-600">
          <li class="flex gap-2">${icon('file-check', 'w-4 h-4 text-leaf mt-0.5 shrink-0')}NIB dari sistem OSS</li>
          <li class="flex gap-2">${icon('file-check', 'w-4 h-4 text-leaf mt-0.5 shrink-0')}KTP pemilik usaha</li>
          <li class="flex gap-2">${icon('file-check', 'w-4 h-4 text-leaf mt-0.5 shrink-0')}Minimal 1 foto produk</li>
        </ul>
      </div>
    </aside>
  </div>`;
}
function stepper() {
  return `<ol class="grid grid-cols-4 gap-2">${STEPS.map((s, i) => {
    const n = i + 1, done = n < FORM_STEP, on = n === FORM_STEP;
    return `<li class="flex flex-col gap-2">
      <span class="h-1.5 rounded-full ${done || on ? 'bg-ocean' : 'bg-line'}"></span>
      <span class="flex items-center gap-2 text-[12px] font-semibold ${on ? 'text-navy' : done ? 'text-ocean' : 'text-slate-400'}">
        <span class="grid place-items-center w-5 h-5 rounded-full text-[10px] ${done ? 'bg-ocean text-white' : on ? 'bg-navy text-white' : 'bg-line text-slate-500'}">${done ? '✓' : n}</span><span class="hidden sm:inline">${s}</span></span></li>`;
  }).join('')}</ol>`;
}
function validStep(n) {
  const fs = $(`[data-step="${n}"]`);
  for (const el of $$('input,select,textarea', fs)) { if (!el.checkValidity()) { el.reportValidity(); return false; } }
  return true;
}
function showStep() {
  $$('[data-step]').forEach((fs) => (fs.hidden = +fs.dataset.step !== FORM_STEP));
  $('#stepper').innerHTML = stepper();
  $('#btn-prev').classList.toggle('invisible', FORM_STEP === 1);
  $('#btn-next').classList.toggle('hidden', FORM_STEP === 4);
  $('#btn-submit').classList.toggle('hidden', FORM_STEP !== 4);
  $('#step-label').textContent = `Langkah ${FORM_STEP} dari 4`;
}

/* ---------- Cek status ---------- */
let STATUS_RESULT = null;
function pubStatus() {
  const samples = DB.pengajuan.filter((p) => ['Perlu Revisi', 'Menunggu Verifikasi', 'Diterima'].includes(p.status));
  const ex = ['Perlu Revisi', 'Menunggu Verifikasi', 'Diterima'].map((s) => samples.find((p) => p.status === s)).filter(Boolean);
  return `
  <div class="max-w-3xl mx-auto">
    <div class="mb-5">
      <p class="text-[11px] font-bold uppercase tracking-[.16em] text-ocean">Layanan mandiri</p>
      <h1 class="page-title mt-1 !text-2xl">Cek Status Pengajuan</h1>
      <p class="text-sm text-slate-500 mt-1">Masukkan nomor registrasi, NIK, atau NIB yang Anda pakai saat mengajukan.</p>
    </div>
    <form class="card p-4 flex flex-col sm:flex-row gap-2" onsubmit="return App.cekStatus(event)">
      <label class="search !w-full !h-11 flex-1">${icon('search')}<input id="cek-q" placeholder="REG-2611-1061 / NIK / NIB" value="${esc(STATUS_RESULT?.q || '')}" required></label>
      <button class="btn btn-primary h-11 justify-center">Cek status</button>
    </form>
    <p class="mt-2 text-[12px] text-slate-500">Contoh untuk demo: ${ex.map((p) => `<button class="wlink font-semibold" onclick="App.cekFill('${p.reg}')">${p.reg}</button>`).join(' · ')}</p>
    <div id="cek-result" class="mt-5">${statusResult()}</div>
  </div>`;
}
function statusResult() {
  if (!STATUS_RESULT) return '';
  const p = DB.pengajuan.find((x) => x.reg === STATUS_RESULT.reg);
  if (!p) return `<div class="card p-8 text-center"><span class="inline-grid place-items-center w-11 h-11 rounded-full bg-rose-50 text-[#E0524B]">${icon('search-x', 'w-5 h-5')}</span><p class="mt-3 font-semibold text-navy">Pengajuan tidak ditemukan</p><p class="text-sm text-slate-500 mt-1">Periksa kembali nomor yang Anda masukkan.</p></div>`;
  const s = p.status;
  const stages = [
    ['Diterima sistem', 'done'],
    ['Verifikasi dokumen', s === 'Menunggu Verifikasi' ? 'now' : s === 'Perlu Revisi' ? 'warn' : 'done'],
    ['Keputusan', s === 'Diterima' ? 'done' : s === 'Ditolak' ? 'fail' : 'wait'],
  ];
  const sty = { done: 'bg-leaf text-white', now: 'bg-ocean text-white ring-4 ring-sky/30', warn: 'bg-[#F08C3A] text-white ring-4 ring-orange-200', fail: 'bg-[#E0524B] text-white', wait: 'bg-line text-slate-400' };
  const ic = { done: 'check', now: 'loader', warn: 'alert-triangle', fail: 'x', wait: 'circle' };
  return `<div class="card overflow-hidden rise">
    <div class="px-6 py-5 flex flex-wrap items-start justify-between gap-3 border-b border-line">
      <div><p class="text-[12px] text-slate-500">${esc(p.reg)} · diajukan ${tgl(p.tanggal)}</p><h2 class="text-lg font-extrabold text-navy mt-0.5">${esc(p.namaUsaha)}</h2><p class="text-[12px] text-slate-500 mt-0.5">${esc(p.pemilik)} · NIK ${maskNik(p.nik)} · ${esc(W(p.wilayah).nama)}</p></div>
      ${pjTag(s)}
    </div>
    <div class="px-6 py-6">
      <ol class="grid grid-cols-3">${stages.map(([l, st], i) => `
        <li class="relative flex flex-col items-center text-center">
          ${i ? `<span class="absolute top-4 right-1/2 w-full h-0.5 ${st === 'wait' ? 'bg-line' : 'bg-leaf'}"></span>` : ''}
          <span class="relative grid place-items-center w-8 h-8 rounded-full ${sty[st]}">${icon(ic[st], 'w-4 h-4')}</span>
          <span class="mt-2 text-[12px] font-semibold ${st === 'wait' ? 'text-slate-400' : 'text-navy'}">${l}</span></li>`).join('')}</ol>
      ${s === 'Perlu Revisi' ? `
        <div class="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <p class="text-[13px] font-bold text-[#B45309] flex items-center gap-2">${icon('message-square-warning', 'w-4 h-4')}Catatan dari petugas</p>
          <p class="mt-1.5 text-[13px] text-slate-700">${esc(p.catatan)}</p>
          <form class="mt-3 flex flex-col sm:flex-row gap-2" onsubmit="return App.kirimRevisi(event,'${p.reg}')">
            <label class="flex-1 flex items-center gap-2 h-10 px-3 rounded-lg bg-white border border-orange-200 cursor-pointer text-[13px] text-slate-600">${icon('paperclip', 'w-4 h-4 text-slate-400')}<span data-fname="rev" class="truncate">Pilih dokumen perbaikan</span><input type="file" name="rev" class="sr-only" required accept=".pdf,.jpg,.jpeg,.png" onchange="App.fileName(this)"></label>
            <button class="btn btn-warn">${icon('send')}Kirim perbaikan</button>
          </form>
        </div>` : ''}
      ${s === 'Ditolak' ? `<div class="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-slate-700"><b class="text-[#E0524B]">Alasan:</b> ${esc(p.catatan)}</div>` : ''}
      ${s === 'Diterima' ? `<div class="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[13px] text-slate-700">Usaha Anda terdaftar sebagai UMKM binaan. Petugas wilayah akan menghubungi melalui ${esc(p.hp.slice(0, 4))}••••${esc(p.hp.slice(-3))} untuk program berikutnya.</div>` : ''}
      <h3 class="card-title mt-7">Riwayat</h3>
      <ul class="mt-3 border-l-2 border-line ml-1.5 space-y-4">${[...p.riwayat].reverse().map((r) => `
        <li class="relative pl-5"><span class="absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-2 ring-white" style="background:${STATUS_PJ[r.status] || '#005A9C'}"></span>
          <div class="text-[13px] font-semibold text-navy">${esc(r.status)}</div><div class="text-[11px] text-slate-400">${tglJam(r.tgl)}</div>
          ${r.catatan ? `<div class="text-[12px] text-slate-600 mt-1">${esc(r.catatan)}</div>` : ''}</li>`).join('')}</ul>
    </div>
  </div>`;
}

/* ---------- aksi publik ---------- */
Object.assign(App, {
  pubKat(v) { UI.pub.kat = v; rerender(); },
  pubKom(v) { UI.pub.kom = v; rerender(); },
  potQ(v) { UI.pot.q = v; const q = v.toLowerCase(); $('#pot-grid').innerHTML = potCards(DB.wilayah.filter((w) => !q || [w.nama, w.sektor, ...w.komoditas].join(' ').toLowerCase().includes(q))); icons(); },
  fileName(input) { const el = $(`[data-fname="${input.name}"]`, input.closest('label')); if (el && input.files[0]) { const f = input.files[0]; el.textContent = `${f.name} · ${Math.max(1, Math.round(f.size / 1024))} KB`; el.classList.add('text-ocean', 'font-semibold'); } },
  skalaHint(v) {
    const el = $('#skala-hint'); if (!el) return;
    const n = +v; if (!n) { el.textContent = 'Isi omzet'; el.removeAttribute('style'); return; }
    const s = n > 50000 ? 'Di atas menengah' : skalaOf(n);
    el.textContent = s; el.setAttribute('style', SKALA_STYLE[s] || 'background:#FDE2E1;color:#B42318');
  },
  step(d) {
    if (d > 0 && !validStep(FORM_STEP)) return;
    FORM_STEP = Math.min(4, Math.max(1, FORM_STEP + d)); showStep();
    $('#daftar-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  submitDaftar(e) {
    e.preventDefault();
    if (!validStep(4)) return false;
    const f = new FormData(e.target);
    const g = (k) => String(f.get(k) || '').trim();
    const fn = (k) => (f.get(k) && f.get(k).name ? f.get(k).name : null);
    const d = new Date();
    const reg = `REG-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-${String(1100 + DB.pengajuan.length * 7 + Math.floor(Math.random() * 6)).padStart(4, '0')}`;
    const omzet = +g('omzet');
    const p = {
      reg, tanggal: nowISO(), namaUsaha: g('namaUsaha'), pemilik: g('pemilik'), nik: g('nik'), nib: g('nib'), kategori: g('kategori'), wilayah: g('wilayah'),
      omzet, skala: skalaOf(omzet), tenagaKerja: +g('tenagaKerja'), tahunBerdiri: +g('tahunBerdiri'), hp: g('hp'), email: g('email'), alamat: g('alamat'), deskripsi: g('deskripsi'),
      qris: g('qris') === '1', dokumen: { nib: fn('nib'), ktp: fn('ktp'), foto: fn('foto') }, cek: { nib: false, ktp: false, foto: false }, catatan: '', status: 'Menunggu Verifikasi',
      riwayat: [{ status: 'Diajukan', tgl: nowISO(), catatan: 'Formulir dikirim melalui portal publik.', oleh: 'Pemohon' }], umkmId: null,
    };
    DB.pengajuan.unshift(p); save();
    $('#daftar-card').innerHTML = `<div class="p-8 sm:p-10 text-center rise">
      <span class="inline-grid place-items-center w-14 h-14 rounded-full bg-emerald-50 text-leaf">${icon('check-circle-2', 'w-7 h-7')}</span>
      <h2 class="mt-4 text-xl font-extrabold text-navy">Pengajuan terkirim</h2>
      <p class="mt-1 text-sm text-slate-500">Simpan nomor registrasi ini untuk memantau status pengajuan.</p>
      <div class="mt-5 inline-flex items-center gap-3 rounded-xl bg-canvas px-5 py-3">
        <span class="text-xl font-extrabold tracking-wider text-ocean">${reg}</span>
        <button class="p-1.5 rounded-md text-slate-400 hover:text-navy" title="Salin" onclick="navigator.clipboard&&navigator.clipboard.writeText('${reg}');App.toast('Nomor registrasi disalin')">${icon('copy', 'w-4 h-4')}</button>
      </div>
      <div class="mt-7 flex flex-wrap justify-center gap-2">
        <button class="btn btn-primary" onclick="App.cekFill('${reg}')">${icon('search-check')}Cek status sekarang</button>
        <a href="#/publik" class="btn btn-ghost">Kembali ke beranda</a>
      </div></div>`;
    icons(); window.scrollTo({ top: 0, behavior: 'smooth' });
    return false;
  },
  cekStatus(e) {
    e.preventDefault();
    const q = $('#cek-q').value.trim();
    const p = DB.pengajuan.find((x) => x.reg.toLowerCase() === q.toLowerCase() || x.nik === q || x.nib === q);
    STATUS_RESULT = { q, reg: p ? p.reg : null };
    $('#cek-result').innerHTML = statusResult(); icons();
    return false;
  },
  cekFill(reg) {
    STATUS_RESULT = { q: reg, reg };
    if (location.hash !== '#/publik/status') location.hash = '#/publik/status'; else rerender();
  },
  kirimRevisi(e, reg) {
    e.preventDefault();
    const p = DB.pengajuan.find((x) => x.reg === reg);
    const file = e.target.rev.files[0];
    if (!p || !file) return false;
    const missing = Object.keys(p.dokumen).find((k) => !p.dokumen[k]) || (p.catatan.toLowerCase().includes('ktp') ? 'ktp' : 'foto');
    p.dokumen[missing] = file.name; p.cek[missing] = false;
    p.status = 'Menunggu Verifikasi';
    p.riwayat.push({ status: 'Menunggu Verifikasi', tgl: nowISO(), catatan: `Pemohon mengunggah perbaikan dokumen (${file.name}).`, oleh: 'Pemohon' });
    save(); toast('Perbaikan terkirim, menunggu verifikasi ulang');
    $('#cek-result').innerHTML = statusResult(); icons();
    return false;
  },
  toast,
});

Object.assign(PUBLIC_PAGES, {
  dashboard: [pubDashboard, afterPubDashboard],
  potensi: [pubPotensi, null],
  daftar: [pubDaftar, null],
  status: [pubStatus, null],
});
