/* Halaman internal: dashboard eksekutif, data UMKM, program BI, verifikasi, referensi, pengguna. */
'use strict';

const actBtns = (items) => `<div class="flex items-center justify-end gap-1.5">${items.map(([ic, color, fn, title]) => `<button class="act" style="background:${color}" title="${title}" onclick="${fn}">${icon(ic)}</button>`).join('')}</div>`;
const AB_EDIT = '#3FA66B', AB_VIEW = '#005A9C', AB_DEL = '#E0524B';
const wilayahOpts = (all = true) => [...(all && !scopeW() ? [['', 'Semua wilayah']] : []), ...scopedWilayah().map((w) => [w.id, w.nama])];

/* =========================================================
   EXECUTIVE DASHBOARD
   ========================================================= */
function dashCtx() {
  const d = UI.dash;
  const wsel = scopeW() || d.wil;
  const wl = DB.wilayah.filter((w) => !wsel || w.id === wsel);
  const um = DB.umkm.filter((u) => !wsel || u.wilayah === wsel);
  const prAll = DB.program.filter((p) => !wsel || p.wilayah === wsel);
  const pr = d.year === 'all' ? prAll : prAll.filter((p) => p.mulai.slice(0, 4) === d.year);
  const pj = DB.pengajuan.filter((p) => !wsel || p.wilayah === wsel);
  return { wl, um, pr, pj };
}
function rasioRows(wl, um, pr) {
  return wl.map((w) => {
    const u = um.filter((x) => x.wilayah === w.id);
    const p = pr.filter((x) => x.wilayah === w.id);
    const reach = new Set(p.flatMap((x) => x.peserta)).size;
    const jangkauan = u.length ? reach / u.length : 0;
    const gap = w.potensi / 100 - jangkauan;
    const status = jangkauan < 0.25 && w.potensi >= 65 ? ['Prioritas', '#E0524B'] : jangkauan < 0.45 ? ['Perlu perhatian', '#E3A008'] : ['Memadai', '#3FA66B'];
    return { w, n: u.length, prog: p.length, reach, jangkauan, gap, status };
  }).sort((a, b) => b.gap - a.gap);
}

function pageDashboard() {
  const { wl, um, pr, pj } = dashCtx();
  const sk = { Mikro: 0, Kecil: 0, Menengah: 0 }; um.forEach((u) => sk[u.skala]++);
  const st = { Direncanakan: 0, Berjalan: 0, Selesai: 0 }; pr.forEach((p) => st[progStatus(p)]++);
  const reached = new Set(pr.flatMap((p) => p.peserta)).size;
  const pend = pj.filter((p) => p.status === 'Menunggu Verifikasi').length;
  const rows = rasioRows(wl, um, pr);
  const recent = [...pj].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 5);
  const yr = UI.dash.year === 'all' ? 'semua tahun' : UI.dash.year;

  return `${pageHead({
    title: 'Beranda Analitik',
    sub: `${scopeW() ? 'Wilayah ' + esc(W(scopeW()).nama) : 'Seluruh wilayah kerja'} · per ${tgl(TODAY)}`,
    middle: seg([['2025', '2025'], ['2026', '2026'], ['all', 'Semua tahun']], UI.dash.year, 'App.dashYear'),
    right: isSuper() ? `<div class="w-full sm:w-56">${selectEl(wilayahOpts(), UI.dash.wil, 'App.dashWil', '!h-10')}</div>` : '',
  })}

  <div class="grid grid-cols-2 xl:grid-cols-5 gap-3 mb-4">
    <div class="card p-4"><p class="kpi-label">UMKM binaan</p><p class="kpi-value">${num(um.length)}</p><p class="mt-1.5 text-[12px] text-slate-500">${wl.length} wilayah kerja</p></div>
    <div class="card p-4 col-span-2 xl:col-span-1">
      <p class="kpi-label">Skala usaha</p>
      <div class="mt-2.5 flex h-2.5 rounded-full overflow-hidden">${Object.entries(sk).map(([k, v]) => `<span style="width:${pct(v, um.length)}%;${SKALA_STYLE[k]}"></span>`).join('')}</div>
      <div class="mt-2.5 grid grid-cols-3 text-[11px]">${Object.entries(sk).map(([k, v]) => `<div><div class="font-extrabold text-navy text-[15px] tabular-nums">${v}</div><div class="text-slate-500">${k}</div></div>`).join('')}</div>
    </div>
    <div class="card p-4"><p class="kpi-label">Program BI · ${yr}</p><p class="kpi-value">${pr.length}</p><p class="mt-1.5 text-[12px] text-slate-500">${st.Berjalan} berjalan · ${st.Selesai} selesai · ${st.Direncanakan} rencana</p></div>
    <div class="card p-4"><p class="kpi-label">Terjangkau program</p><p class="kpi-value">${pct(reached, um.length)}%</p><p class="mt-1.5 text-[12px] text-slate-500">${reached} dari ${um.length} UMKM</p></div>
    <a href="#/app/verifikasi" class="card p-4 block hover:border-sky group"><p class="kpi-label flex items-center justify-between">Menunggu verifikasi ${icon('arrow-up-right', 'w-3.5 h-3.5 text-slate-300 group-hover:text-ocean')}</p><p class="kpi-value ${pend ? '!text-[#B7791F]' : ''}">${pend}</p><p class="mt-1.5 text-[12px] text-slate-500">${pj.filter((p) => p.status === 'Perlu Revisi').length} menunggu revisi pemohon</p></a>
  </div>

  <div class="grid xl:grid-cols-5 gap-4 mb-4">
    <div class="card p-5 xl:col-span-3">
      <div class="flex items-center justify-between"><h2 class="card-title">UMKM per wilayah & skala</h2><span class="text-[11px] text-slate-500">jumlah usaha</span></div>
      <div class="mt-4 h-[300px]"><canvas id="ch-skala"></canvas></div>
    </div>
    <div class="card p-5 xl:col-span-2">
      <div class="flex items-center justify-between"><h2 class="card-title">Program per jenis</h2><span class="text-[11px] text-slate-500">${yr}</span></div>
      <div class="mt-4 h-[300px]"><canvas id="ch-jenis"></canvas></div>
    </div>
  </div>

  <div class="grid xl:grid-cols-5 gap-4">
    <div class="card overflow-hidden xl:col-span-3">
      <div class="px-5 py-4 flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="card-title">Potensi vs realisasi program</h2><p class="text-[12px] text-slate-500 mt-0.5">Jangkauan = UMKM unik yang ikut program ÷ UMKM binaan. Diurutkan dari selisih terbesar.</p></div>
        <div class="flex items-center gap-3 text-[11px] text-slate-500"><span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-ice"></span>Potensi</span><span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-ocean"></span>Jangkauan</span></div>
      </div>
      <div class="overflow-x-auto"><table class="tbl">
        <thead><tr><th>Wilayah</th><th class="w-[38%]">Potensi / jangkauan</th><th>Program</th><th>UMKM</th><th>Status</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>
          <td><div class="font-semibold text-navy">${esc(wShort(r.w.id))}</div><div class="text-[11px] text-slate-400">${esc(r.w.sektor)}</div></td>
          <td>
            <div class="flex items-center gap-2"><div class="flex-1 h-2 rounded-full bg-canvas"><div class="h-2 rounded-full bg-ice" style="width:${r.w.potensi}%"></div></div><span class="w-9 text-right text-[11px] font-bold text-slate-500 tabular-nums">${r.w.potensi}</span></div>
            <div class="flex items-center gap-2 mt-1"><div class="flex-1 h-2 rounded-full bg-canvas"><div class="h-2 rounded-full bg-ocean" style="width:${Math.round(r.jangkauan * 100)}%"></div></div><span class="w-9 text-right text-[11px] font-bold text-ocean tabular-nums">${Math.round(r.jangkauan * 100)}%</span></div>
          </td>
          <td class="font-bold text-navy tabular-nums">${r.prog}</td>
          <td class="tabular-nums">${r.reach}<span class="text-slate-400">/${r.n}</span></td>
          <td>${tag(r.status[0], r.status[1])}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
    <div class="card xl:col-span-2 flex flex-col">
      <div class="px-5 py-4 flex items-center justify-between"><h2 class="card-title">Pengajuan terbaru</h2><a href="#/app/verifikasi" class="text-[12px] font-semibold text-ocean hover:text-navy">Lihat semua</a></div>
      <ul class="divide-y divide-line border-t border-line">${recent.map((p) => `
        <li><button class="w-full text-left px-5 py-3 flex items-center gap-3 hover:bg-[#F5FAFD]" onclick="App.openVerif('${p.reg}')">
          <span class="grid place-items-center w-9 h-9 rounded-full text-[11px] font-extrabold shrink-0" style="background:${K(p.kategori).warna}1f;color:${K(p.kategori).warna}">${initials(p.namaUsaha)}</span>
          <span class="flex-1 min-w-0"><span class="block text-[13px] font-semibold text-navy truncate">${esc(p.namaUsaha)}</span><span class="block text-[11px] text-slate-400">${esc(wShort(p.wilayah))} · ${tgl(p.tanggal)}</span></span>
          ${pjTag(p.status)}</button></li>`).join('') || '<li class="px-5 py-10 text-center text-sm text-slate-400">Belum ada pengajuan.</li>'}</ul>
    </div>
  </div>`;
}
function afterDashboard() {
  const { wl, um, pr } = dashCtx();
  mkChart('ch-skala', {
    type: 'bar',
    data: { labels: wl.map((w) => wShort(w.id)), datasets: ['Mikro', 'Kecil', 'Menengah'].map((s) => ({ label: s, data: wl.map((w) => um.filter((u) => u.wilayah === w.id && u.skala === s).length), backgroundColor: { Mikro: '#A0E0EF', Kecil: '#60C1E5', Menengah: '#005A9C' }[s], borderRadius: 3, maxBarThickness: 18 })) },
    options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: GRID, ticks: { precision: 0 } }, y: { stacked: true, grid: { display: false }, ticks: { color: '#1B365D', font: { weight: 600 } } } } },
  });
  const jenis = window.JENIS_PROGRAM.map((j) => ({ j, prog: pr.filter((p) => p.jenis === j.id) })).filter((x) => x.prog.length).sort((a, b) => b.prog.length - a.prog.length);
  mkChart('ch-jenis', {
    type: 'bar',
    data: { labels: jenis.map((x) => x.j.nama), datasets: [
      { label: 'Program', data: jenis.map((x) => x.prog.length), backgroundColor: '#005A9C', borderRadius: 3, maxBarThickness: 14, xAxisID: 'x' },
      { label: 'Peserta', data: jenis.map((x) => x.prog.reduce((s, p) => s + p.peserta.length, 0)), backgroundColor: '#A0E0EF', borderRadius: 3, maxBarThickness: 14, xAxisID: 'x2' },
    ] },
    options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } },
      scales: { x: { position: 'bottom', grid: GRID, ticks: { precision: 0 }, title: { display: true, text: 'program' } }, x2: { position: 'top', grid: { display: false }, ticks: { precision: 0 }, title: { display: true, text: 'peserta' } }, y: { grid: { display: false }, ticks: { color: '#1B365D', font: { weight: 600 } } } } },
  });
}

/* =========================================================
   DATA MASTER UMKM
   ========================================================= */
function programCountMap() { const m = {}; DB.program.forEach((p) => p.peserta.forEach((id) => (m[id] = (m[id] || 0) + 1))); return m; }
function filteredUmkm() {
  const f = UI.umkm; const q = f.q.toLowerCase();
  return scopedUmkm().filter((u) => (f.skala === 'all' || u.skala === f.skala) && (!f.kat || u.kategori === f.kat) && (!f.wil || u.wilayah === f.wil) && (!f.status || u.status === f.status)
    && (!q || `${u.nama} ${u.pemilik} ${u.id} ${u.nib}`.toLowerCase().includes(q)));
}
function pageUmkm() {
  const f = UI.umkm; const all = scopedUmkm();
  const c = (s) => all.filter((u) => u.skala === s).length;
  return `${pageHead({
    title: 'Data UMKM',
    actions: `<button class="rbtn bg-leaf" title="Tambah UMKM" onclick="App.umkmForm()">${icon('plus')}</button><button class="rbtn bg-ocean" title="Atur ulang filter" onclick="App.umkmReset()">${icon('rotate-ccw')}</button>`,
    middle: seg([['all', 'Semua', all.length], ['Mikro', 'Mikro', c('Mikro')], ['Kecil', 'Kecil', c('Kecil')], ['Menengah', 'Menengah', c('Menengah')]], f.skala, 'App.umkmSkala'),
    right: searchBox(f.q, 'App.umkmQ', 'Cari nama, pemilik, NIB…'),
  })}
  <div class="flex flex-wrap items-center gap-2 mb-3">
    <div class="w-full sm:w-48">${selectEl([['', 'Semua kategori'], ...DB.kategori.map((k) => [k.id, k.nama])], f.kat, "App.umkmF.bind(null,'kat')")}</div>
    ${scopeW() ? '' : `<div class="w-full sm:w-52">${selectEl(wilayahOpts(), f.wil, "App.umkmF.bind(null,'wil')")}</div>`}
    <div class="w-full sm:w-40">${selectEl([['', 'Semua status'], ['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']], f.status, "App.umkmF.bind(null,'status')")}</div>
    <button class="btn btn-ghost btn-sm !h-9 sm:ml-auto" onclick="App.umkmCsv()">${icon('download')}Unduh CSV</button>
  </div>
  <div class="card overflow-hidden" id="umkm-table"></div>`;
}
function refreshUmkm() {
  const f = UI.umkm; const list = filteredUmkm(); const pc = programCountMap();
  const start = (f.page - 1) * f.per;
  const rows = list.slice(start, start + f.per);
  $('#umkm-table').innerHTML = `<div class="overflow-x-auto"><table class="tbl">
    <thead><tr><th class="w-10">#</th><th>Nama usaha</th><th>Pemilik</th><th>Kategori</th><th>Wilayah</th><th>Skala</th><th class="text-right">Omzet/thn</th><th>Program</th><th class="text-right">Aksi</th></tr></thead>
    <tbody>${rows.map((u, i) => `<tr>
      <td class="text-slate-400 tabular-nums">${start + i + 1}</td>
      <td><button class="text-left" onclick="App.umkmDetail('${u.id}')"><div class="font-semibold text-navy hover:text-ocean">${esc(u.nama)}</div><div class="text-[11px] text-slate-400">${u.id} · sejak ${u.tahunBerdiri}</div><div class="text-[11px] font-semibold ${u.status === 'Aktif' ? 'text-leaf' : 'text-slate-400'}">${u.status}${u.qris ? ' · QRIS' : ''}</div></button></td>
      <td><div class="text-navy">${esc(u.pemilik)}</div><div class="text-[11px] text-slate-400">${esc(u.hp)}</div></td>
      <td>${katTag(u.kategori)}</td>
      <td><span class="wlink">${esc(wShort(u.wilayah))}</span></td>
      <td>${skalaTag(u.skala)}</td>
      <td class="text-right font-semibold text-navy tabular-nums whitespace-nowrap">${rupiah(u.omzet)}</td>
      <td>${pc[u.id] ? `<span class="chip">${pc[u.id]} program</span>` : '<span class="text-[12px] text-slate-400">Belum</span>'}</td>
      <td>${actBtns([['pencil', AB_EDIT, `App.umkmForm('${u.id}')`, 'Ubah'], ['eye', AB_VIEW, `App.umkmDetail('${u.id}')`, 'Detail'], ['trash-2', AB_DEL, `App.umkmDel('${u.id}')`, 'Hapus']])}</td>
    </tr>`).join('') || emptyRow(9, 'Tidak ada UMKM yang cocok dengan filter.')}</tbody></table></div>
    ${pager('umkm', list.length, 'umkm')}`;
  icons();
}
REFRESH.umkm = refreshUmkm;

function umkmDetailHtml(u) {
  const progs = DB.program.filter((p) => p.peserta.includes(u.id)).sort((a, b) => b.mulai.localeCompare(a.mulai));
  const avail = DB.program.filter((p) => p.wilayah === u.wilayah && !p.peserta.includes(u.id) && progStatus(p) !== 'Selesai');
  const hist = u.riwayatOmzet || [];
  const maxO = Math.max(1, ...hist.map((h) => h.v));
  const growth = hist.length > 1 ? Math.round(((hist[hist.length - 1].v - hist[0].v) / hist[0].v) * 100) : null;
  return `
  <div class="bg-navy text-white px-6 pt-5 pb-6">
    <div class="flex items-center justify-between"><span class="text-[11px] font-bold uppercase tracking-wider text-ice">${u.id}</span>
      <div class="flex gap-1"><button class="p-1.5 rounded-md text-white/70 hover:bg-white/10" title="Ubah" onclick="App.umkmForm('${u.id}')">${icon('pencil', 'w-4 h-4')}</button><button class="p-1.5 rounded-md text-white/70 hover:bg-white/10" onclick="App.closeDrawer()">${icon('x', 'w-4 h-4')}</button></div></div>
    <h2 class="mt-2 text-xl font-extrabold">${esc(u.nama)}</h2>
    <p class="text-[13px] text-white/65">${esc(u.pemilik)} · ${esc(W(u.wilayah).nama)}</p>
    <div class="mt-3 flex flex-wrap gap-1.5">${katTag(u.kategori)}${skalaTag(u.skala)}${tag(u.status, u.status === 'Aktif' ? '#3FA66B' : '#64748B')}${u.qris ? tag('QRIS', '#2C9FC7') : ''}</div>
  </div>
  <div class="p-5 space-y-4">
    <section class="card p-5">
      <dl class="dl grid grid-cols-2 gap-x-4 gap-y-3.5">
        <div><dt>NIB</dt><dd class="tabular-nums">${esc(u.nib)}</dd></div>
        <div><dt>NIK pemilik</dt><dd class="tabular-nums">${esc(u.nik)}</dd></div>
        <div><dt>No. HP</dt><dd>${esc(u.hp)}</dd></div>
        <div><dt>Tenaga kerja</dt><dd>${u.tenagaKerja} orang</dd></div>
        <div><dt>Tahun berdiri</dt><dd>${u.tahunBerdiri}</dd></div>
        <div><dt>Bergabung binaan</dt><dd>${tgl(u.bergabung)}</dd></div>
        <div class="col-span-2"><dt>Alamat</dt><dd>${esc(u.alamat)}</dd></div>
      </dl>
    </section>
    <section class="card p-5">
      <div class="flex items-center justify-between"><h3 class="card-title">Perkembangan omzet</h3>${growth != null ? `<span class="tag" style="background:${growth >= 0 ? '#3FA66B' : '#E0524B'}">${growth >= 0 ? '+' : ''}${growth}% sejak ${hist[0].th}</span>` : ''}</div>
      <div class="mt-4 flex items-end gap-4 h-36">${hist.map((h, i) => `
        <div class="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
          <span class="text-[11px] font-bold text-navy tabular-nums">${rupiah(h.v)}</span>
          <span class="w-full max-w-[56px] rounded-t-md ${i === hist.length - 1 ? 'bg-ocean' : 'bg-sky'}" style="height:${Math.max(6, (h.v / maxO) * 100)}%"></span>
          <span class="text-[11px] text-slate-500">${h.th}</span></div>`).join('')}</div>
    </section>
    <section class="card p-5">
      <div class="flex items-center justify-between"><h3 class="card-title">Riwayat program BI</h3><span class="chip">${progs.length} program</span></div>
      ${progs.length ? `<ul class="mt-4 border-l-2 border-line ml-1.5 space-y-4">${progs.map((p) => `
        <li class="relative pl-5"><span class="absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-2 ring-white" style="background:${STATUS_PRG[progStatus(p)]}"></span>
          <div class="text-[11px] text-slate-400">${tgl(p.mulai)} – ${tgl(p.selesai)}</div>
          <div class="text-[13px] font-semibold text-navy">${esc(p.nama)}</div>
          <div class="mt-1 flex flex-wrap gap-1"><span class="chip">${esc(J(p.jenis).nama)}</span>${prgTag(progStatus(p))}</div></li>`).join('')}</ul>`
        : '<p class="mt-3 text-[13px] text-slate-400">Belum pernah mengikuti program.</p>'}
      <div class="mt-5 pt-4 border-t border-line">
        <span class="lbl">Daftarkan ke program</span>
        ${avail.length ? `<div class="mt-1.5 flex gap-2"><select id="add-prog" class="input h-9 text-[13px]">${avail.map((p) => `<option value="${p.id}">${esc(p.nama)} (${progStatus(p)})</option>`).join('')}</select><button class="btn btn-primary btn-sm !h-9" onclick="App.umkmAddProg('${u.id}')">${icon('plus')}Tambah</button></div>`
          : '<p class="mt-1.5 text-[12px] text-slate-400">Tidak ada program aktif/terencana di wilayah ini yang belum diikuti.</p>'}
      </div>
    </section>
  </div>`;
}

function umkmFormHtml(u) {
  const lockW = !!scopeW();
  return `<form id="f-umkm" class="grid sm:grid-cols-2 gap-4" onsubmit="return App.umkmSave(event,'${u.id || ''}')">
    <label class="sm:col-span-2"><span class="lbl">Nama usaha *</span><input name="nama" value="${esc(u.nama)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Nama pemilik *</span><input name="pemilik" value="${esc(u.pemilik)}" class="input mt-1.5" required></label>
    <label><span class="lbl">No. HP *</span><input name="hp" value="${esc(u.hp)}" class="input mt-1.5" required pattern="08\\d{8,12}"></label>
    <label><span class="lbl">NIK (16 digit) *</span><input name="nik" value="${esc(u.nik)}" class="input mt-1.5" required pattern="\\d{16}" maxlength="16"></label>
    <label><span class="lbl">NIB (13 digit) *</span><input name="nib" value="${esc(u.nib)}" class="input mt-1.5" required pattern="\\d{13}" maxlength="13"></label>
    <label><span class="lbl">Kategori *</span><select name="kategori" class="input mt-1.5">${DB.kategori.map((k) => `<option value="${k.id}" ${k.id === u.kategori ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></label>
    <label><span class="lbl">Wilayah kerja *</span><select name="wilayah" class="input mt-1.5" ${lockW ? 'disabled' : ''}>${scopedWilayah().map((w) => `<option value="${w.id}" ${w.id === u.wilayah ? 'selected' : ''}>${esc(w.nama)}</option>`).join('')}</select></label>
    <label><span class="lbl">Omzet per tahun (juta) *</span><input name="omzet" type="number" min="1" value="${esc(u.omzet)}" class="input mt-1.5" required oninput="App.formSkala(this.value)"></label>
    <label><span class="lbl">Skala (otomatis)</span><div class="mt-1.5 h-10 flex items-center" id="f-skala">${u.omzet ? skalaTag(skalaOf(+u.omzet)) : '<span class="chip">—</span>'}</div></label>
    <label><span class="lbl">Tenaga kerja *</span><input name="tenagaKerja" type="number" min="1" value="${esc(u.tenagaKerja)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Tahun berdiri *</span><input name="tahunBerdiri" type="number" min="1950" max="2026" value="${esc(u.tahunBerdiri)}" class="input mt-1.5" required></label>
    <label class="sm:col-span-2"><span class="lbl">Alamat *</span><input name="alamat" value="${esc(u.alamat)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Status</span><select name="status" class="input mt-1.5">${['Aktif', 'Nonaktif'].map((s) => `<option ${s === u.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    <label class="flex items-center gap-2.5 sm:mt-6 text-[13px] text-navy font-medium"><input type="checkbox" name="qris" ${u.qris ? 'checked' : ''} class="w-4 h-4 accent-[#005A9C]">Sudah memakai QRIS</label>
  </form>`;
}

/* =========================================================
   PROGRAM BI
   ========================================================= */
function filteredProgram() {
  const f = UI.program; const q = f.q.toLowerCase();
  return scopedProgram().filter((p) => (f.status === 'all' || progStatus(p) === f.status) && (!f.wil || p.wilayah === f.wil) && (!f.jenis || p.jenis === f.jenis) && (!q || `${p.nama} ${p.id} ${p.lokasi}`.toLowerCase().includes(q)))
    .sort((a, b) => b.mulai.localeCompare(a.mulai));
}
function pageProgram() {
  const f = UI.program; const all = scopedProgram();
  const c = (s) => all.filter((p) => progStatus(p) === s).length;
  return `${pageHead({
    title: 'Program BI',
    actions: `<button class="rbtn bg-leaf" title="Tambah program" onclick="App.progForm()">${icon('plus')}</button><button class="rbtn bg-ocean" title="Atur ulang filter" onclick="App.progReset()">${icon('rotate-ccw')}</button>`,
    middle: seg([['all', 'Semua', all.length], ['Direncanakan', 'Direncanakan', c('Direncanakan')], ['Berjalan', 'Berjalan', c('Berjalan')], ['Selesai', 'Selesai', c('Selesai')]], f.status, 'App.progStatusF'),
    right: searchBox(f.q, 'App.progQ', 'Cari program atau lokasi…'),
  })}
  <div class="flex flex-wrap items-center gap-2 mb-3">
    <div class="w-full sm:w-60">${selectEl([['', 'Semua jenis program'], ...window.JENIS_PROGRAM.map((j) => [j.id, j.nama])], f.jenis, "App.progF.bind(null,'jenis')")}</div>
    ${scopeW() ? '' : `<div class="w-full sm:w-52">${selectEl(wilayahOpts(), f.wil, "App.progF.bind(null,'wil')")}</div>`}
  </div>
  <div class="card overflow-hidden" id="prog-table"></div>`;
}
function refreshProgram() {
  const f = UI.program; const list = filteredProgram();
  const start = (f.page - 1) * f.per;
  $('#prog-table').innerHTML = `<div class="overflow-x-auto"><table class="tbl">
    <thead><tr><th>Program</th><th>Jenis</th><th>Wilayah</th><th>Jadwal</th><th>Peserta</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
    <tbody>${list.slice(start, start + f.per).map((p) => {
      const s = progStatus(p); const fill = pct(p.peserta.length, p.target);
      return `<tr>
        <td><button class="text-left" onclick="App.progDetail('${p.id}')"><div class="font-semibold text-navy hover:text-ocean">${esc(p.nama)}</div><div class="text-[11px] text-slate-400">${p.id} · ${esc(p.lokasi)}</div></button></td>
        <td><span class="chip">${esc(J(p.jenis).nama)}</span></td>
        <td><span class="wlink">${esc(wShort(p.wilayah))}</span></td>
        <td class="whitespace-nowrap"><div class="text-navy">${tgl(p.mulai)}</div><div class="text-[11px] text-slate-400">s.d. ${tgl(p.selesai)}</div></td>
        <td class="min-w-[130px]"><div class="flex items-center justify-between text-[12px]"><b class="text-navy tabular-nums">${p.peserta.length}/${p.target}</b><span class="text-slate-400">${fill}%</span></div><div class="mt-1 h-1.5 rounded-full bg-canvas"><div class="h-1.5 rounded-full ${fill >= 100 ? 'bg-leaf' : 'bg-ocean'}" style="width:${Math.min(100, fill)}%"></div></div></td>
        <td>${prgTag(s)}</td>
        <td>${actBtns([['pencil', AB_EDIT, `App.progForm('${p.id}')`, 'Ubah'], ['users', AB_VIEW, `App.progDetail('${p.id}')`, 'Peserta'], ['trash-2', AB_DEL, `App.progDel('${p.id}')`, 'Hapus']])}</td>
      </tr>`;
    }).join('') || emptyRow(7, 'Tidak ada program yang cocok dengan filter.')}</tbody></table></div>
    ${pager('program', list.length, 'program')}`;
  icons();
}
REFRESH.program = refreshProgram;

function progDetailHtml(p) {
  const s = progStatus(p);
  const peserta = p.peserta.map((id) => DB.umkm.find((u) => u.id === id)).filter(Boolean);
  const cand = DB.umkm.filter((u) => u.wilayah === p.wilayah && u.status === 'Aktif' && !p.peserta.includes(u.id));
  return `
  <div class="bg-navy text-white px-6 pt-5 pb-6">
    <div class="flex items-center justify-between"><span class="text-[11px] font-bold uppercase tracking-wider text-ice">${p.id}</span>
      <div class="flex gap-1"><button class="p-1.5 rounded-md text-white/70 hover:bg-white/10" title="Ubah" onclick="App.progForm('${p.id}')">${icon('pencil', 'w-4 h-4')}</button><button class="p-1.5 rounded-md text-white/70 hover:bg-white/10" onclick="App.closeDrawer()">${icon('x', 'w-4 h-4')}</button></div></div>
    <h2 class="mt-2 text-xl font-extrabold leading-snug">${esc(p.nama)}</h2>
    <div class="mt-3 flex flex-wrap gap-1.5"><span class="tag !bg-white/15">${esc(J(p.jenis).nama)}</span>${prgTag(s)}</div>
  </div>
  <div class="p-5 space-y-4">
    <section class="card p-5">
      <dl class="dl grid grid-cols-2 gap-x-4 gap-y-3.5">
        <div><dt>Wilayah</dt><dd>${esc(W(p.wilayah).nama)}</dd></div>
        <div><dt>Lokasi</dt><dd>${esc(p.lokasi)}</dd></div>
        <div><dt>Mulai</dt><dd>${tgl(p.mulai)}</dd></div>
        <div><dt>Selesai</dt><dd>${tgl(p.selesai)}</dd></div>
        <div class="col-span-2"><dt>Deskripsi</dt><dd class="!font-normal text-slate-600">${esc(p.deskripsi)}</dd></div>
      </dl>
    </section>
    <section class="card overflow-hidden">
      <div class="px-5 py-4 flex items-center justify-between"><h3 class="card-title">Peserta UMKM</h3><span class="chip">${peserta.length} / target ${p.target}</span></div>
      <div class="px-5 pb-4 flex gap-2">
        ${cand.length ? `<select id="add-peserta" class="input h-9 text-[13px]">${cand.map((u) => `<option value="${u.id}">${esc(u.nama)} — ${esc(u.pemilik)}</option>`).join('')}</select><button class="btn btn-primary btn-sm !h-9" onclick="App.progAddPeserta('${p.id}')">${icon('plus')}Tambah</button>` : '<p class="text-[12px] text-slate-400">Semua UMKM aktif di wilayah ini sudah terdaftar.</p>'}
      </div>
      <ul class="divide-y divide-line border-t border-line max-h-[420px] overflow-y-auto scroll-thin">${peserta.map((u, i) => `
        <li class="px-5 py-2.5 flex items-center gap-3">
          <span class="w-5 text-[11px] text-slate-400 tabular-nums">${i + 1}</span>
          <span class="flex-1 min-w-0"><button class="block text-[13px] font-semibold text-navy hover:text-ocean truncate text-left" onclick="App.umkmDetail('${u.id}')">${esc(u.nama)}</button><span class="block text-[11px] text-slate-400">${esc(u.pemilik)} · ${u.skala}</span></span>
          ${katTag(u.kategori)}
          <button class="p-1 rounded text-slate-300 hover:text-[#E0524B]" title="Keluarkan" onclick="App.progRemovePeserta('${p.id}','${u.id}')">${icon('x', 'w-4 h-4')}</button>
        </li>`).join('') || '<li class="px-5 py-8 text-center text-[13px] text-slate-400">Belum ada peserta.</li>'}</ul>
    </section>
  </div>`;
}
function progFormHtml(p) {
  return `<form id="f-prog" class="grid sm:grid-cols-2 gap-4" onsubmit="return App.progSave(event,'${p.id || ''}')">
    <label class="sm:col-span-2"><span class="lbl">Nama program *</span><input name="nama" value="${esc(p.nama)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Jenis *</span><select name="jenis" class="input mt-1.5">${window.JENIS_PROGRAM.map((j) => `<option value="${j.id}" ${j.id === p.jenis ? 'selected' : ''}>${esc(j.nama)}</option>`).join('')}</select></label>
    <label><span class="lbl">Wilayah *</span><select name="wilayah" class="input mt-1.5" ${scopeW() || (p.id && p.peserta.length) ? 'disabled' : ''}>${scopedWilayah().map((w) => `<option value="${w.id}" ${w.id === p.wilayah ? 'selected' : ''}>${esc(w.nama)}</option>`).join('')}</select></label>
    <label><span class="lbl">Tanggal mulai *</span><input type="date" name="mulai" value="${esc(p.mulai)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Tanggal selesai *</span><input type="date" name="selesai" value="${esc(p.selesai)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Target peserta *</span><input type="number" name="target" min="1" value="${esc(p.target)}" class="input mt-1.5" required></label>
    <label><span class="lbl">Lokasi *</span><input name="lokasi" value="${esc(p.lokasi)}" class="input mt-1.5" required></label>
    <label class="sm:col-span-2"><span class="lbl">Deskripsi</span><textarea name="deskripsi" rows="3" class="input mt-1.5">${esc(p.deskripsi)}</textarea></label>
  </form>`;
}

/* =========================================================
   VERIFIKASI & KURASI
   ========================================================= */
const PJ_TABS = ['Menunggu Verifikasi', 'Perlu Revisi', 'Diterima', 'Ditolak', 'Semua'];
function pageVerif() {
  const all = scopedPengajuan();
  const tab = UI.verif.tab;
  const items = all.filter((p) => tab === 'Semua' || p.status === tab).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  if (!items.find((i) => i.reg === UI.verif.sel)) UI.verif.sel = items[0]?.reg || null;
  const sel = items.find((i) => i.reg === UI.verif.sel);
  return `${pageHead({
    title: 'Verifikasi Pengajuan',
    sub: 'Kotak masuk dari formulir pengajuan mitra di portal publik',
    middle: seg(PJ_TABS.map((t) => [t, t === 'Menunggu Verifikasi' ? 'Menunggu' : t, t === 'Semua' ? all.length : all.filter((p) => p.status === t).length]), tab, 'App.verifTab'),
  })}
  <div class="grid lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
    <div class="card overflow-hidden lg:sticky lg:top-3">
      <div class="px-4 py-3 bg-ocean text-white text-[11px] font-bold uppercase tracking-wider flex justify-between"><span>Kotak masuk</span><span>${items.length}</span></div>
      <ul class="divide-y divide-line max-h-[calc(100vh-200px)] overflow-y-auto scroll-thin">${items.map((p) => `
        <li><button class="w-full text-left px-4 py-3 flex gap-3 ${p.reg === UI.verif.sel ? 'bg-[#E6F4FA] shadow-[inset_3px_0_0_#005A9C]' : 'hover:bg-[#F5FAFD]'}" onclick="App.verifSel('${p.reg}')">
          <span class="mt-1.5 w-2 h-2 rounded-full shrink-0" style="background:${STATUS_PJ[p.status]}"></span>
          <span class="flex-1 min-w-0">
            <span class="flex items-center justify-between gap-2"><span class="text-[13px] font-semibold text-navy truncate">${esc(p.namaUsaha)}</span><span class="text-[10px] text-slate-400 whitespace-nowrap">${tgl(p.tanggal)}</span></span>
            <span class="block text-[11px] text-slate-500 truncate">${p.reg} · ${esc(wShort(p.wilayah))}</span>
            <span class="mt-1 flex gap-1">${katTag(p.kategori)}${Object.values(p.dokumen).some((d) => !d) ? tag('Dokumen kurang', '#E0524B') : ''}</span>
          </span></button></li>`).join('') || '<li class="px-4 py-12 text-center text-[13px] text-slate-400">Tidak ada pengajuan di tab ini.</li>'}</ul>
    </div>
    <div id="verif-detail">${sel ? verifDetail(sel) : `<div class="card p-12 text-center text-slate-400">${icon('inbox', 'w-8 h-8 mx-auto')}<p class="mt-2 text-sm">Pilih pengajuan untuk diperiksa.</p></div>`}</div>
  </div>`;
}
function verifDetail(p) {
  const docs = [['nib', 'Dokumen NIB'], ['ktp', 'KTP pemilik'], ['foto', 'Foto produk']];
  const open = p.status === 'Menunggu Verifikasi' || p.status === 'Perlu Revisi';
  const allOk = docs.every(([k]) => p.dokumen[k] && p.cek[k]);
  return `<div class="card overflow-hidden rise">
    <div class="px-6 py-5 border-b border-line flex flex-wrap items-start justify-between gap-3">
      <div><p class="text-[12px] text-slate-500">${p.reg} · masuk ${tglJam(p.tanggal)}</p><h2 class="text-lg font-extrabold text-navy mt-0.5">${esc(p.namaUsaha)}</h2>
        <div class="mt-2 flex flex-wrap gap-1.5">${katTag(p.kategori)}${skalaTag(p.skala)}<span class="chip">${esc(W(p.wilayah).nama)}</span></div></div>
      ${pjTag(p.status)}
    </div>
    <div class="grid xl:grid-cols-2">
      <div class="p-6 xl:border-r border-line space-y-6">
        <section><h3 class="card-title mb-3">Pemohon</h3>
          <dl class="dl grid grid-cols-2 gap-x-4 gap-y-3">
            <div><dt>Nama</dt><dd>${esc(p.pemilik)}</dd></div><div><dt>NIK</dt><dd class="tabular-nums">${esc(p.nik)}</dd></div>
            <div><dt>No. HP</dt><dd>${esc(p.hp)}</dd></div><div><dt>Email</dt><dd>${esc(p.email || '—')}</dd></div>
          </dl></section>
        <section><h3 class="card-title mb-3">Profil usaha</h3>
          <dl class="dl grid grid-cols-2 gap-x-4 gap-y-3">
            <div><dt>NIB</dt><dd class="tabular-nums">${esc(p.nib)}</dd></div><div><dt>Berdiri</dt><dd>${p.tahunBerdiri}</dd></div>
            <div><dt>Omzet/tahun</dt><dd>${rupiah(p.omzet)}</dd></div><div><dt>Tenaga kerja</dt><dd>${p.tenagaKerja} orang</dd></div>
            <div><dt>QRIS</dt><dd>${p.qris ? 'Sudah' : 'Belum'}</dd></div><div><dt>Alamat</dt><dd>${esc(p.alamat)}</dd></div>
            <div class="col-span-2"><dt>Produk/layanan</dt><dd class="!font-normal text-slate-600">${esc(p.deskripsi)}</dd></div>
          </dl></section>
      </div>
      <div class="p-6 space-y-6 border-t xl:border-t-0 border-line">
        <section><h3 class="card-title mb-3">Kelengkapan dokumen</h3>
          <ul class="space-y-2">${docs.map(([k, l]) => `
            <li class="flex items-center gap-3 rounded-xl border ${p.dokumen[k] ? 'border-line' : 'border-rose-200 bg-rose-50'} px-3 py-2.5">
              <span class="grid place-items-center w-8 h-8 rounded-lg ${p.dokumen[k] ? 'bg-[#E6F4FA] text-ocean' : 'bg-white text-[#E0524B]'} shrink-0">${icon(p.dokumen[k] ? 'file-text' : 'file-x', 'w-4 h-4')}</span>
              <span class="flex-1 min-w-0"><span class="block text-[13px] font-semibold text-navy">${l}</span><span class="block text-[11px] ${p.dokumen[k] ? 'text-slate-500' : 'text-[#E0524B] font-semibold'} truncate">${esc(p.dokumen[k] || 'Belum diunggah')}</span></span>
              ${p.dokumen[k] ? `<label class="flex items-center gap-1.5 text-[12px] font-semibold ${p.cek[k] ? 'text-leaf' : 'text-slate-500'} ${open ? 'cursor-pointer' : ''}"><input type="checkbox" class="w-4 h-4 accent-[#3FA66B]" ${p.cek[k] ? 'checked' : ''} ${open ? '' : 'disabled'} onchange="App.docCek('${p.reg}','${k}',this.checked)">Sesuai</label>` : ''}
            </li>`).join('')}</ul></section>
        ${open ? `<section><h3 class="card-title mb-3">Keputusan</h3>
          <textarea id="v-note" rows="3" class="input" placeholder="Catatan untuk pemohon (wajib untuk revisi atau penolakan)">${esc(p.status === 'Perlu Revisi' ? '' : p.catatan)}</textarea>
          <div class="mt-3 flex flex-wrap gap-2">
            <button class="btn btn-success flex-1 justify-center" ${allOk ? '' : 'title="Tandai semua dokumen sesuai terlebih dahulu"'} onclick="App.verifAct('${p.reg}','Diterima')">${icon('check')}Setujui</button>
            <button class="btn btn-warn" onclick="App.verifAct('${p.reg}','Perlu Revisi')">${icon('rotate-ccw')}Minta revisi</button>
            <button class="btn btn-danger" onclick="App.verifAct('${p.reg}','Ditolak')">${icon('x')}Tolak</button>
          </div>
          <p class="mt-2 text-[11px] text-slate-500">Setujui akan otomatis menambahkan usaha ini ke Data Master UMKM.</p></section>`
        : p.status === 'Diterima' && p.umkmId ? `<div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[13px] text-slate-700 flex items-center justify-between gap-3"><span>Sudah masuk Data Master sebagai <b>${p.umkmId}</b>.</span><button class="btn btn-sm btn-ghost" onclick="App.umkmDetail('${p.umkmId}')">Buka profil</button></div>`
        : `<div class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-slate-700"><b class="text-[#E0524B]">Alasan penolakan:</b> ${esc(p.catatan)}</div>`}
        <section><h3 class="card-title mb-3">Riwayat</h3>
          <ul class="border-l-2 border-line ml-1.5 space-y-3.5">${[...p.riwayat].reverse().map((r) => `
            <li class="relative pl-5"><span class="absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-2 ring-white" style="background:${STATUS_PJ[r.status] || '#005A9C'}"></span>
              <div class="text-[13px] font-semibold text-navy">${esc(r.status)} <span class="font-normal text-slate-400">· ${esc(r.oleh || '')}</span></div><div class="text-[11px] text-slate-400">${tglJam(r.tgl)}</div>
              ${r.catatan ? `<div class="text-[12px] text-slate-600 mt-0.5">${esc(r.catatan)}</div>` : ''}</li>`).join('')}</ul></section>
      </div>
    </div>
  </div>`;
}

/* =========================================================
   POTENSI WILAYAH & KATEGORI
   ========================================================= */
function pageRef() {
  const t = UI.ref.tab;
  return `${pageHead({
    title: 'Potensi & Kategori',
    actions: t === 'kategori' && isSuper() ? `<button class="rbtn bg-leaf" title="Tambah kategori" onclick="App.katForm()">${icon('plus')}</button>` : '',
    middle: seg([['kategori', 'Kategori usaha'], ['potensi', 'Potensi wilayah']], t, 'App.refTab'),
  })}
  ${t === 'kategori' ? refKategori() : refPotensi()}`;
}
function refKategori() {
  return `<div class="card overflow-hidden"><div class="overflow-x-auto"><table class="tbl">
    <thead><tr><th>Kode</th><th>Kategori</th><th>Deskripsi</th><th>UMKM</th><th class="text-right">Aksi</th></tr></thead>
    <tbody>${DB.kategori.map((k) => {
      const n = DB.umkm.filter((u) => u.kategori === k.id).length;
      return `<tr><td class="text-slate-400 font-semibold">${k.id}</td><td>${tag(k.nama, k.warna)}</td><td class="max-w-md">${esc(k.deskripsi)}</td><td class="font-bold text-navy tabular-nums">${n}</td>
        <td>${isSuper() ? actBtns([['pencil', AB_EDIT, `App.katForm('${k.id}')`, 'Ubah'], ['trash-2', AB_DEL, `App.katDel('${k.id}')`, 'Hapus']]) : '<span class="block text-right text-[11px] text-slate-400">Hanya Super Admin</span>'}</td></tr>`;
    }).join('')}</tbody></table></div></div>`;
}
function refPotensi() {
  return `<div class="card overflow-hidden"><div class="overflow-x-auto"><table class="tbl">
    <thead><tr><th>Wilayah</th><th>Sektor unggulan</th><th>Komoditas</th><th>Indeks</th><th>Diperbarui</th><th class="text-right">Aksi</th></tr></thead>
    <tbody>${DB.wilayah.map((w) => `<tr>
      <td><div class="font-semibold text-navy">${esc(w.nama)}</div><div class="text-[11px] text-slate-400 max-w-xs line-clamp-2">${esc(w.narasi)}</div></td>
      <td class="whitespace-nowrap">${esc(w.sektor)}</td>
      <td><div class="flex flex-wrap gap-1 max-w-xs">${w.komoditas.map((k) => `<span class="chip">${esc(k)}</span>`).join('')}</div></td>
      <td class="min-w-[110px]"><div class="flex items-center gap-2"><div class="flex-1 h-1.5 rounded-full bg-canvas"><div class="h-1.5 rounded-full bg-ocean" style="width:${w.potensi}%"></div></div><b class="text-navy tabular-nums text-[12px]">${w.potensi}</b></div></td>
      <td class="whitespace-nowrap text-[12px]">${tgl(w.diperbarui)}</td>
      <td>${inScope(w.id) ? actBtns([['pencil', AB_EDIT, `App.potForm('${w.id}')`, 'Ubah']]) : '<span class="block text-right text-[11px] text-slate-400">Di luar cakupan</span>'}</td>
    </tr>`).join('')}</tbody></table></div></div>`;
}

/* =========================================================
   PENGGUNA & HAK AKSES
   ========================================================= */
function pageUsers() {
  const perms = [
    ['Lihat dashboard analitik', 'Semua wilayah', 'Wilayah sendiri'],
    ['Kelola data master UMKM', 'Semua wilayah', 'Wilayah sendiri'],
    ['Kelola program BI & peserta', 'Semua wilayah', 'Wilayah sendiri'],
    ['Verifikasi pengajuan mitra', 'Semua wilayah', 'Wilayah sendiri'],
    ['Ubah narasi potensi wilayah', 'Semua wilayah', 'Wilayah sendiri'],
    ['Kelola kategori usaha', true, false],
    ['Kelola pengguna & hak akses', true, false],
  ];
  const cell = (v) => (v === true ? `<span class="inline-grid place-items-center w-6 h-6 rounded-full bg-emerald-50 text-leaf">${icon('check', 'w-3.5 h-3.5')}</span>` : v === false ? `<span class="inline-grid place-items-center w-6 h-6 rounded-full bg-slate-100 text-slate-400">${icon('minus', 'w-3.5 h-3.5')}</span>` : `<span class="chip">${v}</span>`);
  return `${pageHead({
    title: 'Pengguna & Hak Akses',
    actions: `<button class="rbtn bg-leaf" title="Tambah pengguna" onclick="App.userForm()">${icon('user-plus')}</button>`,
    right: searchBox(UI.users.q, 'App.usersQ', 'Cari nama atau username…'),
  })}
  <div class="card overflow-hidden mb-4" id="users-table"></div>
  <div class="grid xl:grid-cols-3 gap-4">
    <div class="card overflow-hidden xl:col-span-2">
      <div class="px-5 py-4"><h2 class="card-title">Matriks hak akses</h2><p class="text-[12px] text-slate-500 mt-0.5">Admin Wilayah otomatis dibatasi ke wilayah kerja yang ditetapkan pada akunnya.</p></div>
      <div class="overflow-x-auto"><table class="tbl"><thead><tr><th>Fitur</th><th class="text-center">Super Admin</th><th class="text-center">Admin Wilayah</th></tr></thead>
        <tbody>${perms.map(([f, a, b]) => `<tr><td class="text-navy font-medium">${f}</td><td class="text-center">${cell(a)}</td><td class="text-center">${cell(b)}</td></tr>`).join('')}</tbody></table></div>
    </div>
    <div class="card p-5">
      <h2 class="card-title">Data canvas</h2>
      <p class="mt-2 text-[13px] text-slate-600 leading-relaxed">Perubahan di canvas ini disimpan di peramban Anda. Pulihkan bila ingin kembali ke data contoh awal.</p>
      <button class="btn btn-ghost mt-4" onclick="App.resetData()">${icon('database-backup')}Pulihkan data contoh</button>
    </div>
  </div>`;
}
function refreshUsers() {
  const q = UI.users.q.toLowerCase();
  const list = DB.users.filter((u) => !q || `${u.nama} ${u.username}`.toLowerCase().includes(q));
  const self = me().id;
  $('#users-table').innerHTML = `<div class="overflow-x-auto"><table class="tbl">
    <thead><tr><th>Pengguna</th><th>Username</th><th>Peran</th><th>Wilayah kerja</th><th>Status</th><th>Login terakhir</th><th class="text-right">Aksi</th></tr></thead>
    <tbody>${list.map((u) => `<tr>
      <td><div class="flex items-center gap-2.5"><span class="grid place-items-center w-8 h-8 rounded-full ${u.role === 'Super Admin' ? 'bg-navy text-white' : 'bg-ice text-navy'} text-[11px] font-extrabold">${initials(u.nama)}</span><span class="font-semibold text-navy">${esc(u.nama)}${u.id === self ? ' <span class="text-[11px] font-normal text-slate-400">(Anda)</span>' : ''}</span></div></td>
      <td class="font-mono text-[12px]">${esc(u.username)}</td>
      <td>${tag(u.role, u.role === 'Super Admin' ? '#1B365D' : '#005A9C')}</td>
      <td>${u.wilayah ? `<span class="wlink">${esc(W(u.wilayah).nama)}</span>` : '<span class="chip">Semua wilayah</span>'}</td>
      <td><span class="text-[12px] font-semibold ${u.status === 'Aktif' ? 'text-leaf' : 'text-slate-400'}">● ${u.status}</span></td>
      <td class="text-[12px] whitespace-nowrap">${tglJam(u.lastLogin)}</td>
      <td>${actBtns([['pencil', AB_EDIT, `App.userForm('${u.id}')`, 'Ubah'], ...(u.id === self ? [] : [['trash-2', AB_DEL, `App.userDel('${u.id}')`, 'Hapus']])])}</td>
    </tr>`).join('') || emptyRow(7, 'Pengguna tidak ditemukan.')}</tbody></table></div>`;
  icons();
}
REFRESH.users = refreshUsers;

/* =========================================================
   AKSI
   ========================================================= */
const fdata = (form) => { const f = new FormData(form); return (k) => String(f.get(k) ?? '').trim(); };

Object.assign(App, {
  /* dashboard */
  dashYear(v) { UI.dash.year = v; rerender(); },
  dashWil(v) { UI.dash.wil = v; rerender(); },
  openVerif(reg) { const p = DB.pengajuan.find((x) => x.reg === reg); UI.verif.tab = p.status; UI.verif.sel = reg; location.hash = '#/app/verifikasi'; },

  /* umkm */
  umkmQ(v) { UI.umkm.q = v; UI.umkm.page = 1; refreshUmkm(); },
  umkmSkala(v) { UI.umkm.skala = v; UI.umkm.page = 1; rerender(); },
  umkmF(k, v) { UI.umkm[k] = v; UI.umkm.page = 1; refreshUmkm(); },
  umkmReset() { Object.assign(UI.umkm, { q: '', skala: 'all', kat: '', wil: '', status: '', page: 1 }); rerender(); },
  umkmDetail(id) { const u = DB.umkm.find((x) => x.id === id); if (u) drawer(umkmDetailHtml(u)); },
  formSkala(v) { const el = $('#f-skala'); if (el) el.innerHTML = +v ? skalaTag(skalaOf(+v)) : '<span class="chip">—</span>'; },
  umkmForm(id) {
    const u = id ? DB.umkm.find((x) => x.id === id) : { nama: '', pemilik: '', nik: '', nib: '', kategori: DB.kategori[0].id, wilayah: scopeW() || DB.wilayah[0].id, omzet: '', tenagaKerja: '', tahunBerdiri: '', alamat: '', hp: '', qris: false, status: 'Aktif' };
    modal({ title: id ? 'Ubah data UMKM' : 'Tambah UMKM', size: 'max-w-2xl', body: umkmFormHtml(u), footer: `<button class="btn btn-ghost" onclick="App.closeModal()">Batal</button><button class="btn btn-primary" form="f-umkm">${icon('save')}Simpan</button>` });
  },
  umkmSave(e, id) {
    e.preventDefault();
    const g = fdata(e.target);
    const omzet = +g('omzet');
    const data = { nama: g('nama'), pemilik: g('pemilik'), hp: g('hp'), nik: g('nik'), nib: g('nib'), kategori: g('kategori'), omzet, skala: skalaOf(omzet), tenagaKerja: +g('tenagaKerja'), tahunBerdiri: +g('tahunBerdiri'), alamat: g('alamat'), status: g('status'), qris: e.target.qris.checked };
    if (!scopeW()) data.wilayah = g('wilayah');
    const dup = DB.umkm.find((x) => x.nib === data.nib && x.id !== id);
    if (dup) { toast(`NIB sudah dipakai oleh ${dup.nama}`, 'err'); return false; }
    if (id) {
      const u = DB.umkm.find((x) => x.id === id);
      const yr = 2026;
      const h = (u.riwayatOmzet ||= []).find((x) => x.th === yr);
      if (h) h.v = omzet; else u.riwayatOmzet.push({ th: yr, v: omzet });
      Object.assign(u, data); toast('Data UMKM diperbarui');
    } else {
      const max = Math.max(0, ...DB.umkm.map((x) => +x.id.split('-')[1]));
      const nu = { id: 'UMK-' + String(max + 1).padStart(4, '0'), wilayah: scopeW(), ...data, bergabung: nowISO().slice(0, 10), riwayatOmzet: [{ th: 2026, v: omzet }] };
      DB.umkm.unshift(nu); toast('UMKM ditambahkan');
    }
    save(); closeModal();
    if ($('#umkm-table')) refreshUmkm();
    if ($('#drawer-root').innerHTML && id) App.umkmDetail(id);
    return false;
  },
  umkmDel(id) {
    const u = DB.umkm.find((x) => x.id === id);
    const n = DB.program.filter((p) => p.peserta.includes(id)).length;
    confirmBox(`Hapus <b>${esc(u.nama)}</b> dari data master?${n ? ` UMKM ini juga akan dikeluarkan dari ${n} program.` : ''} Tindakan ini tidak dapat dibatalkan.`, () => {
      DB.umkm = DB.umkm.filter((x) => x.id !== id);
      DB.program.forEach((p) => (p.peserta = p.peserta.filter((x) => x !== id)));
      save(); toast('UMKM dihapus'); refreshUmkm();
    });
  },
  umkmAddProg(uid) {
    const pid = $('#add-prog').value; const p = DB.program.find((x) => x.id === pid);
    p.peserta.push(uid); save(); toast('Didaftarkan ke ' + p.nama);
    App.umkmDetail(uid); if ($('#umkm-table')) refreshUmkm();
  },
  umkmCsv() {
    const list = filteredUmkm();
    const head = ['ID', 'Nama Usaha', 'Pemilik', 'NIB', 'Kategori', 'Wilayah', 'Skala', 'Omzet (juta/thn)', 'Tenaga Kerja', 'QRIS', 'Status'];
    const rows = list.map((u) => [u.id, u.nama, u.pemilik, "'" + u.nib, K(u.kategori)?.nama, W(u.wilayah)?.nama, u.skala, u.omzet, u.tenagaKerja, u.qris ? 'Ya' : 'Tidak', u.status]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `data-umkm-${nowISO().slice(0, 10)}.csv`; a.click();
    toast(`${list.length} baris diekspor`);
  },

  /* program */
  progQ(v) { UI.program.q = v; UI.program.page = 1; refreshProgram(); },
  progStatusF(v) { UI.program.status = v; UI.program.page = 1; rerender(); },
  progF(k, v) { UI.program[k] = v; UI.program.page = 1; refreshProgram(); },
  progReset() { Object.assign(UI.program, { q: '', status: 'all', wil: '', jenis: '', page: 1 }); rerender(); },
  progDetail(id) { const p = DB.program.find((x) => x.id === id); if (p) drawer(progDetailHtml(p)); },
  progForm(id) {
    const p = id ? DB.program.find((x) => x.id === id) : { nama: '', jenis: 'QRIS', wilayah: scopeW() || DB.wilayah[0].id, mulai: '', selesai: '', target: 20, lokasi: '', deskripsi: '', peserta: [] };
    modal({ title: id ? 'Ubah program' : 'Tambah program BI', size: 'max-w-2xl', body: progFormHtml(p), footer: `<button class="btn btn-ghost" onclick="App.closeModal()">Batal</button><button class="btn btn-primary" form="f-prog">${icon('save')}Simpan</button>` });
  },
  progSave(e, id) {
    e.preventDefault();
    const g = fdata(e.target);
    if (g('selesai') < g('mulai')) { toast('Tanggal selesai tidak boleh sebelum tanggal mulai', 'err'); return false; }
    const data = { nama: g('nama'), jenis: g('jenis'), mulai: g('mulai'), selesai: g('selesai'), target: +g('target'), lokasi: g('lokasi'), deskripsi: g('deskripsi') };
    const wSel = e.target.wilayah.disabled ? null : g('wilayah');
    if (id) { const p = DB.program.find((x) => x.id === id); Object.assign(p, data, wSel ? { wilayah: wSel } : {}); toast('Program diperbarui'); }
    else {
      const max = Math.max(0, ...DB.program.map((x) => +x.id.split('-')[1]));
      DB.program.unshift({ id: 'PRG-' + String(max + 1).padStart(3, '0'), wilayah: wSel || scopeW(), peserta: [], ...data }); toast('Program ditambahkan');
    }
    save(); closeModal();
    if ($('#prog-table')) refreshProgram();
    if ($('#drawer-root').innerHTML && id) App.progDetail(id);
    return false;
  },
  progDel(id) {
    const p = DB.program.find((x) => x.id === id);
    confirmBox(`Hapus program <b>${esc(p.nama)}</b>? Riwayat keikutsertaan ${p.peserta.length} UMKM pada program ini ikut terhapus.`, () => {
      DB.program = DB.program.filter((x) => x.id !== id); save(); toast('Program dihapus'); rerender();
    });
  },
  progAddPeserta(pid) {
    const p = DB.program.find((x) => x.id === pid); const uid = $('#add-peserta').value;
    p.peserta.push(uid); save(); App.progDetail(pid); refreshProgram();
    if (p.peserta.length > p.target) toast('Peserta melebihi target', 'warn'); else toast('Peserta ditambahkan');
  },
  progRemovePeserta(pid, uid) {
    const p = DB.program.find((x) => x.id === pid);
    p.peserta = p.peserta.filter((x) => x !== uid); save(); App.progDetail(pid); refreshProgram(); toast('Peserta dikeluarkan');
  },

  /* verifikasi */
  verifTab(v) { UI.verif.tab = v; UI.verif.sel = null; rerender(); },
  verifSel(reg) { UI.verif.sel = reg; rerender(); },
  docCek(reg, k, v) {
    const p = DB.pengajuan.find((x) => x.reg === reg); p.cek[k] = v; save();
    $('#verif-detail').innerHTML = verifDetail(p); icons();
  },
  verifAct(reg, status) {
    const p = DB.pengajuan.find((x) => x.reg === reg);
    const note = $('#v-note').value.trim();
    if (status !== 'Diterima' && !note) { toast('Tulis catatan untuk pemohon terlebih dahulu', 'err'); $('#v-note').focus(); return; }
    if (status === 'Diterima' && !['nib', 'ktp', 'foto'].every((k) => p.dokumen[k] && p.cek[k])) { toast('Tandai semua dokumen "Sesuai" sebelum menyetujui', 'err'); return; }
    const go = () => {
      const u = me();
      p.status = status; p.catatan = note;
      if (status === 'Diterima') {
        const max = Math.max(0, ...DB.umkm.map((x) => +x.id.split('-')[1]));
        const id = 'UMK-' + String(max + 1).padStart(4, '0');
        DB.umkm.unshift({ id, nama: p.namaUsaha, pemilik: p.pemilik, nik: p.nik, nib: p.nib, kategori: p.kategori, wilayah: p.wilayah, skala: p.skala, omzet: p.omzet, tenagaKerja: p.tenagaKerja, tahunBerdiri: p.tahunBerdiri, alamat: p.alamat, hp: p.hp, qris: p.qris, status: 'Aktif', bergabung: nowISO().slice(0, 10), riwayatOmzet: [{ th: 2026, v: p.omzet }] });
        p.umkmId = id;
      }
      p.riwayat.push({ status, tgl: nowISO(), catatan: note || (status === 'Diterima' ? 'Dokumen lengkap. Data masuk ke Data Master UMKM.' : ''), oleh: u.nama });
      save();
      toast(status === 'Diterima' ? `Disetujui · ${p.umkmId} ditambahkan ke Data Master` : status === 'Perlu Revisi' ? 'Permintaan revisi dikirim ke pemohon' : 'Pengajuan ditolak');
      UI.verif.sel = null; rerender();
    };
    if (status === 'Ditolak') confirmBox(`Tolak pengajuan <b>${esc(p.namaUsaha)}</b>? Pemohon akan melihat alasan penolakan di halaman Cek Status.`, go, 'Tolak');
    else go();
  },

  /* referensi */
  refTab(v) { UI.ref.tab = v; rerender(); },
  katForm(id) {
    const k = id ? K(id) : { id: '', nama: '', warna: '#2C9FC7', deskripsi: '' };
    modal({
      title: id ? 'Ubah kategori' : 'Tambah kategori',
      body: `<form id="f-kat" class="grid grid-cols-[1fr_88px] gap-4" onsubmit="return App.katSave(event,'${id || ''}')">
        <label><span class="lbl">Nama kategori *</span><input name="nama" value="${esc(k.nama)}" class="input mt-1.5" required></label>
        <label><span class="lbl">Warna</span><input type="color" name="warna" value="${k.warna}" class="mt-1.5 h-10 w-full rounded-lg border border-line bg-white p-1 cursor-pointer"></label>
        ${id ? '' : `<label><span class="lbl">Kode (3 huruf) *</span><input name="kode" class="input mt-1.5 uppercase" required pattern="[A-Za-z]{3}" maxlength="3"></label><span></span>`}
        <label class="col-span-2"><span class="lbl">Deskripsi</span><textarea name="deskripsi" rows="3" class="input mt-1.5">${esc(k.deskripsi)}</textarea></label></form>`,
      footer: `<button class="btn btn-ghost" onclick="App.closeModal()">Batal</button><button class="btn btn-primary" form="f-kat">${icon('save')}Simpan</button>`,
    });
  },
  katSave(e, id) {
    e.preventDefault(); const g = fdata(e.target);
    if (id) Object.assign(K(id), { nama: g('nama'), warna: g('warna'), deskripsi: g('deskripsi') });
    else {
      const kode = g('kode').toUpperCase();
      if (K(kode)) { toast('Kode kategori sudah dipakai', 'err'); return false; }
      DB.kategori.push({ id: kode, nama: g('nama'), warna: g('warna'), deskripsi: g('deskripsi') });
    }
    save(); closeModal(); toast('Kategori disimpan'); rerender(); return false;
  },
  katDel(id) {
    const n = DB.umkm.filter((u) => u.kategori === id).length;
    if (n) { toast(`Tidak bisa dihapus: masih dipakai ${n} UMKM`, 'err'); return; }
    confirmBox(`Hapus kategori <b>${esc(K(id).nama)}</b>?`, () => { DB.kategori = DB.kategori.filter((k) => k.id !== id); save(); toast('Kategori dihapus'); rerender(); });
  },
  potForm(id) {
    const w = W(id);
    modal({
      title: 'Potensi ' + esc(w.nama), size: 'max-w-xl',
      body: `<form id="f-pot" class="grid sm:grid-cols-[1fr_120px] gap-4" onsubmit="return App.potSave(event,'${id}')">
        <label><span class="lbl">Sektor unggulan *</span><input name="sektor" value="${esc(w.sektor)}" class="input mt-1.5" required></label>
        <label><span class="lbl">Indeks (0–100)</span><input type="number" name="potensi" min="0" max="100" value="${w.potensi}" class="input mt-1.5" required></label>
        <label class="sm:col-span-2"><span class="lbl">Komoditas unggulan (pisahkan dengan koma) *</span><input name="komoditas" value="${esc(w.komoditas.join(', '))}" class="input mt-1.5" required></label>
        <label class="sm:col-span-2"><span class="lbl">Narasi potensi ekonomi *</span><textarea name="narasi" rows="5" class="input mt-1.5" required>${esc(w.narasi)}</textarea></label></form>`,
      footer: `<button class="btn btn-ghost" onclick="App.closeModal()">Batal</button><button class="btn btn-primary" form="f-pot">${icon('save')}Simpan</button>`,
    });
  },
  potSave(e, id) {
    e.preventDefault(); const g = fdata(e.target);
    Object.assign(W(id), { sektor: g('sektor'), potensi: Math.max(0, Math.min(100, +g('potensi'))), komoditas: g('komoditas').split(',').map((s) => s.trim()).filter(Boolean), narasi: g('narasi'), diperbarui: nowISO().slice(0, 10) });
    save(); closeModal(); toast('Potensi wilayah diperbarui · tampil di portal publik'); rerender(); return false;
  },

  /* pengguna */
  usersQ(v) { UI.users.q = v; refreshUsers(); },
  userForm(id) {
    const u = id ? DB.users.find((x) => x.id === id) : { nama: '', username: '', role: 'Admin Wilayah', wilayah: DB.wilayah[0].id, status: 'Aktif' };
    modal({
      title: id ? 'Ubah pengguna' : 'Tambah pengguna', size: 'max-w-xl',
      body: `<form id="f-user" class="grid sm:grid-cols-2 gap-4" onsubmit="return App.userSave(event,'${id || ''}')">
        <label class="sm:col-span-2"><span class="lbl">Nama lengkap *</span><input name="nama" value="${esc(u.nama)}" class="input mt-1.5" required></label>
        <label><span class="lbl">Username *</span><input name="username" value="${esc(u.username)}" class="input mt-1.5" required pattern="[a-z0-9._]{4,}" title="huruf kecil, angka, titik, minimal 4 karakter"></label>
        <label><span class="lbl">${id ? 'Kata sandi baru' : 'Kata sandi *'}</span><input name="password" type="password" class="input mt-1.5" ${id ? 'placeholder="Kosongkan jika tetap"' : 'required'} minlength="6"></label>
        <label><span class="lbl">Peran *</span><select name="role" class="input mt-1.5" onchange="document.getElementById('u-wil').disabled=this.value==='Super Admin'" ${id === me().id ? 'disabled' : ''}>${['Super Admin', 'Admin Wilayah'].map((r) => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label><span class="lbl">Wilayah kerja</span><select id="u-wil" name="wilayah" class="input mt-1.5" ${u.role === 'Super Admin' ? 'disabled' : ''}>${DB.wilayah.map((w) => `<option value="${w.id}" ${w.id === u.wilayah ? 'selected' : ''}>${esc(w.nama)}</option>`).join('')}</select></label>
        <label><span class="lbl">Status</span><select name="status" class="input mt-1.5" ${id === me().id ? 'disabled' : ''}>${['Aktif', 'Nonaktif'].map((s) => `<option ${s === u.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label></form>`,
      footer: `<button class="btn btn-ghost" onclick="App.closeModal()">Batal</button><button class="btn btn-primary" form="f-user">${icon('save')}Simpan</button>`,
    });
  },
  userSave(e, id) {
    e.preventDefault(); const g = fdata(e.target); const f = e.target;
    const username = g('username');
    if (DB.users.find((x) => x.username === username && x.id !== id)) { toast('Username sudah dipakai', 'err'); return false; }
    const role = f.role.disabled ? DB.users.find((x) => x.id === id).role : g('role');
    const data = { nama: g('nama'), username, role, wilayah: role === 'Super Admin' ? null : g('wilayah') };
    if (!f.status.disabled) data.status = g('status');
    if (g('password')) data.password = g('password');
    if (id) Object.assign(DB.users.find((x) => x.id === id), data);
    else DB.users.push({ id: 'U' + (Math.max(0, ...DB.users.map((x) => +x.id.slice(1))) + 1), status: 'Aktif', lastLogin: null, ...data });
    save(); closeModal(); toast('Pengguna disimpan'); refreshUsers(); return false;
  },
  userDel(id) {
    const u = DB.users.find((x) => x.id === id);
    confirmBox(`Hapus akun <b>${esc(u.nama)}</b> (${esc(u.username)})? Pengguna ini tidak bisa masuk lagi.`, () => { DB.users = DB.users.filter((x) => x.id !== id); save(); toast('Pengguna dihapus'); refreshUsers(); });
  },
});

Object.assign(ADMIN_PAGES, {
  dashboard: [pageDashboard, afterDashboard],
  umkm: [pageUmkm, refreshUmkm],
  program: [pageProgram, refreshProgram],
  verifikasi: [pageVerif, null],
  referensi: [pageRef, null],
  pengguna: [pageUsers, refreshUsers],
});

/* boot */
window.addEventListener('hashchange', route);
route();
