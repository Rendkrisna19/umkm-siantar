/* Inti aplikasi: state, helper, komponen, router, layout, login. */
'use strict';

const TODAY = new Date('2026-12-02T09:00:00');
const DB_KEY = 'siumkm-canvas-v1';
const SES_KEY = 'siumkm-session';

let DB = loadDB();
let SESSION = readSession();

function loadDB() {
  try { const raw = localStorage.getItem(DB_KEY); if (raw) { const d = JSON.parse(raw); if (d && d.v === 1) return d; } } catch (e) {}
  return window.SEED();
}
function save() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) {} }
function readSession() { try { return JSON.parse(localStorage.getItem(SES_KEY) || 'null'); } catch (e) { return null; } }
function setSession(s) { SESSION = s; try { s ? localStorage.setItem(SES_KEY, JSON.stringify(s)) : localStorage.removeItem(SES_KEY); } catch (e) {} }

/* ---------- helper ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (n, c = '') => `<i data-lucide="${n}" class="${c}"></i>`;
const icons = () => window.lucide && lucide.createIcons();
const num = (n) => Number(n || 0).toLocaleString('id-ID');
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const rupiah = (jt) => (jt >= 1000 ? 'Rp' + (jt / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M' : 'Rp' + num(jt) + ' jt');
const tgl = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const tglJam = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const nowISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19); };
const initials = (n) => String(n).split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
const maskNik = (n) => (n ? String(n).slice(0, 4) + '••••••••' + String(n).slice(-4) : '—');

const W = (id) => DB.wilayah.find((w) => w.id === id);
const K = (id) => DB.kategori.find((k) => k.id === id);
const J = (id) => window.JENIS_PROGRAM.find((j) => j.id === id);
const wShort = (id) => (W(id)?.nama || '—').replace(/^(Kota|Kab\.) /, '');
const skalaOf = window.SKALA_OF;

const STATUS_PJ = { 'Menunggu Verifikasi': '#E3A008', 'Perlu Revisi': '#F08C3A', Diterima: '#3FA66B', Ditolak: '#E0524B' };
const STATUS_PRG = { Direncanakan: '#60C1E5', Berjalan: '#005A9C', Selesai: '#3FA66B' };
const SKALA_STYLE = { Mikro: 'background:#A0E0EF;color:#1B365D', Kecil: 'background:#60C1E5;color:#1B365D', Menengah: 'background:#005A9C;color:#fff' };

function progStatus(p) {
  const s = new Date(p.mulai + 'T00:00:00'), e = new Date(p.selesai + 'T23:59:59');
  return TODAY < s ? 'Direncanakan' : TODAY > e ? 'Selesai' : 'Berjalan';
}

const tag = (text, color) => `<span class="tag" style="background:${color}">${esc(text)}</span>`;
const katTag = (id) => { const k = K(id); return k ? tag(k.nama, k.warna) : '<span class="chip">—</span>'; };
const skalaTag = (s) => `<span class="tag" style="${SKALA_STYLE[s] || ''}">${esc(s)}</span>`;
const pjTag = (s) => tag(s, STATUS_PJ[s] || '#64748B');
const prgTag = (s) => tag(s, STATUS_PRG[s] || '#64748B');

/* ---------- sesi & cakupan ---------- */
const me = () => (SESSION ? DB.users.find((u) => u.id === SESSION.uid) || null : null);
const isSuper = () => me()?.role === 'Super Admin';
const scopeW = () => { const u = me(); return u && u.role !== 'Super Admin' ? u.wilayah : null; };
const inScope = (wid) => { const s = scopeW(); return !s || s === wid; };
const scopedUmkm = () => DB.umkm.filter((x) => inScope(x.wilayah));
const scopedProgram = () => DB.program.filter((x) => inScope(x.wilayah));
const scopedPengajuan = () => DB.pengajuan.filter((x) => inScope(x.wilayah));
const scopedWilayah = () => DB.wilayah.filter((x) => inScope(x.id));

/* ---------- state UI ---------- */
const UI = {
  umkm: { q: '', skala: 'all', kat: '', wil: '', status: '', page: 1, per: 10 },
  program: { q: '', status: 'all', wil: '', jenis: '', page: 1, per: 10 },
  verif: { tab: 'Menunggu Verifikasi', sel: null },
  ref: { tab: 'kategori' },
  users: { q: '' },
  dash: { year: '2026', wil: '' },
  pub: { kat: '', kom: '' },
  pot: { q: '' },
};

/* ---------- komponen ---------- */
function brand(theme = 'light', compact = false) {
  const t = theme === 'light';
  return `<div class="flex items-center gap-2.5">
    <span class="grid place-items-center w-9 h-9 rounded-xl ${t ? 'bg-white/10 ring-1 ring-white/15' : 'bg-navy'} shrink-0">
      <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none"><rect x="4" y="12" width="3.6" height="8" rx="1.2" fill="#A0E0EF"/><rect x="10.2" y="8" width="3.6" height="12" rx="1.2" fill="#60C1E5"/><rect x="16.4" y="4" width="3.6" height="16" rx="1.2" fill="#fff"/></svg>
    </span>
    <span class="leading-tight">
      <span class="block text-[13px] font-extrabold tracking-wide ${t ? 'text-white' : 'text-navy'}">SI-UMKM SIANTAR</span>
      ${compact ? '' : `<span class="block text-[10px] font-semibold ${t ? 'text-white/55' : 'text-slate-400'}">Bank Indonesia · v0.1</span>`}
    </span>
  </div>`;
}

function seg(options, value, handler) {
  return `<div class="seg">${options.map((o) => {
    const [v, l, c] = Array.isArray(o) ? o : [o, o];
    return `<button type="button" class="${v === value ? 'on' : ''}" onclick="${handler}('${esc(v)}')">${esc(l)}${c != null ? `<span class="count">${c}</span>` : ''}</button>`;
  }).join('')}</div>`;
}

function searchBox(value, handler, ph = 'Cari…') {
  return `<label class="search">${icon('search')}<input value="${esc(value)}" placeholder="${ph}" oninput="${handler}(this.value)"></label>`;
}

function selectEl(opts, value, handler, cls = '') {
  return `<select class="input h-9 text-[13px] ${cls}" onchange="${handler}(this.value)">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
}

function pageHead({ title, sub = '', actions = '', middle = '', right = '' }) {
  return `<div class="flex flex-wrap items-center gap-3 mb-5">
    <div class="flex items-center gap-3 mr-2">
      <div><h1 class="page-title">${title}</h1>${sub ? `<p class="text-[12px] text-slate-500 mt-0.5">${sub}</p>` : ''}</div>
      ${actions}
    </div>
    <div class="flex-1 min-w-0 flex md:justify-center">${middle}</div>
    ${right}
  </div>`;
}

function pager(key, total, refreshFn) {
  const st = UI[key];
  const pages = Math.max(1, Math.ceil(total / st.per));
  if (st.page > pages) st.page = pages;
  const p = st.page;
  const nums = [];
  for (let i = 1; i <= pages; i++) { if (i === 1 || i === pages || Math.abs(i - p) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…'); }
  return `<div class="flex flex-wrap items-center gap-3 justify-between px-4 py-3 border-t border-line bg-[#F8FBFD] text-[12px] text-slate-500">
    <div class="flex items-center gap-1">
      <button class="pg" ${p <= 1 ? 'disabled style="opacity:.35"' : ''} onclick="App.setPage('${key}',${p - 1},'${refreshFn}')">${icon('chevron-left')}</button>
      ${nums.map((n) => (n === '…' ? '<span class="px-1">…</span>' : `<button class="pg ${n === p ? 'on' : ''}" onclick="App.setPage('${key}',${n},'${refreshFn}')">${n}</button>`)).join('')}
      <button class="pg" ${p >= pages ? 'disabled style="opacity:.35"' : ''} onclick="App.setPage('${key}',${p + 1},'${refreshFn}')">${icon('chevron-right')}</button>
    </div>
    <div class="flex items-center gap-4">
      <label class="flex items-center gap-2">Tampilkan
        <select class="h-7 rounded-md border border-line bg-white px-1.5 text-navy" onchange="App.setPer('${key}',this.value,'${refreshFn}')">${[10, 20, 50].map((n) => `<option ${n === st.per ? 'selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      <span>Total: <b class="text-navy">${num(total)}</b></span>
    </div>
  </div>`;
}

function emptyRow(cols, text) {
  return `<tr><td colspan="${cols}" class="!py-14 text-center text-slate-400"><div class="flex flex-col items-center gap-2">${icon('search-x', 'w-6 h-6')}<span>${text}</span></div></td></tr>`;
}

/* ---------- modal, drawer, toast ---------- */
let CONFIRM_CB = null;
function modal({ title, body, footer = '', size = 'max-w-lg' }) {
  $('#modal-root').innerHTML = `<div class="fixed inset-0 z-[60] flex items-start sm:items-center justify-center p-4 overflow-y-auto">
    <div class="fixed inset-0 bg-navy/45" onclick="App.closeModal()"></div>
    <div class="relative w-full ${size} my-8 bg-white rounded-2xl shadow-2xl rise">
      <div class="flex items-center justify-between px-6 pt-5 pb-4 border-b border-line">
        <h3 class="text-[15px] font-extrabold uppercase tracking-wide text-navy">${title}</h3>
        <button class="p-1.5 rounded-md text-slate-400 hover:text-navy hover:bg-canvas" onclick="App.closeModal()">${icon('x', 'w-4 h-4')}</button>
      </div>
      <div class="px-6 py-5">${body}</div>
      ${footer ? `<div class="flex justify-end gap-2 px-6 py-4 border-t border-line bg-[#F8FBFD] rounded-b-2xl">${footer}</div>` : ''}
    </div></div>`;
  icons();
}
function closeModal() { $('#modal-root').innerHTML = ''; CONFIRM_CB = null; }
function confirmBox(text, onOk, okLabel = 'Hapus', danger = true) {
  modal({
    title: 'Konfirmasi', size: 'max-w-md',
    body: `<div class="flex gap-3"><span class="grid place-items-center w-10 h-10 rounded-full ${danger ? 'bg-rose-50 text-rose-500' : 'bg-[#E6F4FA] text-ocean'} shrink-0">${icon(danger ? 'alert-triangle' : 'help-circle', 'w-5 h-5')}</span><p class="text-sm text-slate-600 leading-relaxed pt-2">${text}</p></div>`,
    footer: `<button class="btn btn-ghost" onclick="App.closeModal()">Batal</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" onclick="App.runConfirm()">${okLabel}</button>`,
  });
  CONFIRM_CB = onOk;
}
function drawer(html) {
  $('#drawer-root').innerHTML = `<div class="fixed inset-0 z-50">
    <div class="absolute inset-0 bg-navy/35" onclick="App.closeDrawer()"></div>
    <aside class="absolute right-0 top-0 h-full w-full max-w-xl bg-canvas shadow-2xl overflow-y-auto scroll-thin slidein">${html}</aside></div>`;
  icons();
}
function closeDrawer() { $('#drawer-root').innerHTML = ''; }
function toast(text, type = 'ok') {
  const el = document.createElement('div');
  const c = { ok: 'bg-navy', err: 'bg-[#E0524B]', warn: 'bg-[#B7791F]' }[type];
  el.className = `${c} text-white text-sm font-medium rounded-xl shadow-lg px-4 py-3 flex items-center gap-2.5 rise max-w-sm`;
  el.innerHTML = icon(type === 'ok' ? 'check-circle-2' : 'alert-circle', 'w-4 h-4 shrink-0') + `<span>${esc(text)}</span>`;
  $('#toast-root').appendChild(el); icons();
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 2800);
}

/* ---------- chart & peta ---------- */
let CHARTS = [], MAP = null;
function mkChart(id, cfg) { const el = document.getElementById(id); if (!el || !window.Chart) return; CHARTS.push(new Chart(el, cfg)); }
function destroyViz() { CHARTS.forEach((c) => c.destroy()); CHARTS = []; if (MAP) { MAP.remove(); MAP = null; } }
if (window.Chart) {
  Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
  Chart.defaults.font.size = 11;
  Chart.defaults.color = '#64748B';
  Chart.defaults.plugins.legend.labels.boxWidth = 10;
  Chart.defaults.plugins.legend.labels.boxHeight = 10;
  Chart.defaults.plugins.tooltip.backgroundColor = '#1B365D';
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
}
const GRID = { color: '#E8F0F5' };

/* ---------- layout internal ---------- */
function appLayout(active, content) {
  const u = me();
  const pend = scopedPengajuan().filter((p) => p.status === 'Menunggu Verifikasi').length;
  const allPj = scopedPengajuan();
  const doneP = allPj.filter((p) => p.status === 'Diterima' || p.status === 'Ditolak').length;
  const groups = [
    [['dashboard', 'Beranda', 'layout-dashboard']],
    [['umkm', 'Data UMKM', 'store'], ['program', 'Program BI', 'calendar-range'], ['verifikasi', 'Verifikasi', 'inbox', pend]],
    [['referensi', 'Potensi & Kategori', 'map'], ...(isSuper() ? [['pengguna', 'Pengguna & Akses', 'users']] : [])],
  ];
  const nav = groups.map((g) => `<div class="space-y-0.5">${g.map(([k, l, i, b]) => `
      <a href="#/app/${k}" class="nav-item ${active === k ? 'on' : ''}">${icon(i)}<span class="flex-1">${l}</span>${b ? `<span class="grid place-items-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${active === k ? 'bg-ocean text-white' : 'bg-sky text-navy'}">${b}</span>` : ''}</a>`).join('')}</div>`).join('<div class="mx-3 h-px bg-white/10"></div>');

  return `<div class="min-h-screen lg:flex lg:gap-3 lg:p-3">
    <aside id="sidebar" class="fixed lg:sticky top-0 lg:top-3 left-0 z-40 h-screen lg:h-[calc(100vh-24px)] w-[240px] shrink-0 bg-navy text-white lg:rounded-2xl flex flex-col -translate-x-full lg:translate-x-0 transition-transform duration-200">
      <div class="px-5 pt-5 pb-4 flex items-center justify-between">${brand('light')}<button class="lg:hidden p-1 text-white/60" onclick="App.side(false)">${icon('x', 'w-5 h-5')}</button></div>
      <div class="mx-5 h-px bg-white/10"></div>
      <nav class="flex-1 overflow-y-auto scroll-thin px-3 py-4 space-y-3">
        ${nav}
        <div class="mx-3 h-px bg-white/10"></div>
        <a href="#/publik" class="nav-item">${icon('globe')}<span class="flex-1">Portal Publik</span>${icon('arrow-up-right', '!w-3.5 !h-3.5 opacity-60')}</a>
      </nav>
      <div class="px-4 pb-4 space-y-3">
        <div class="rounded-xl bg-white/[.06] ring-1 ring-white/10 p-3">
          <div class="flex items-center justify-between text-[11px]"><span class="text-white/60 font-semibold uppercase tracking-wider">Cakupan</span><span class="tag !bg-sky !text-navy">${u.wilayah ? esc(wShort(u.wilayah)) : 'Semua wilayah'}</span></div>
          <div class="mt-3 text-[11px] text-white/70">Pengajuan selesai diproses</div>
          <div class="mt-1.5 h-1.5 rounded-full bg-white/10"><div class="h-1.5 rounded-full bg-sky" style="width:${pct(doneP, allPj.length)}%"></div></div>
          <div class="mt-1 text-[11px] text-white/50">${doneP} dari ${allPj.length} · ${pend} menunggu</div>
        </div>
        <div class="flex items-center gap-2.5 rounded-xl bg-white p-2.5">
          <span class="grid place-items-center w-9 h-9 rounded-full bg-ice text-navy text-[12px] font-extrabold shrink-0">${initials(u.nama)}</span>
          <span class="flex-1 min-w-0 leading-tight"><span class="block text-[12px] font-bold text-navy truncate">${esc(u.nama)}</span><span class="block text-[10px] text-slate-500 truncate">${esc(u.role)}</span></span>
          <button title="Keluar" class="p-1.5 rounded-md text-slate-400 hover:text-[#E0524B] hover:bg-rose-50" onclick="App.logout()">${icon('log-out', 'w-4 h-4')}</button>
        </div>
      </div>
    </aside>
    <div id="backdrop" class="fixed inset-0 z-30 bg-navy/40 hidden lg:hidden" onclick="App.side(false)"></div>
    <main class="flex-1 min-w-0 px-4 py-4 lg:px-4 lg:py-3">
      <div class="lg:hidden flex items-center justify-between mb-4 -mx-4 -mt-4 px-4 h-14 bg-navy">
        <button class="p-1.5 text-white" onclick="App.side(true)">${icon('menu', 'w-5 h-5')}</button>${brand('light', true)}<span class="w-8"></span>
      </div>
      <div class="lg:pt-2">${content}</div>
    </main>
  </div>`;
}

/* ---------- layout publik ---------- */
function publicLayout(active, content) {
  const links = [['dashboard', 'Sebaran UMKM', 'map-pinned'], ['potensi', 'Potensi Wilayah', 'sprout'], ['daftar', 'Ajukan Mitra', 'file-plus-2'], ['status', 'Cek Status', 'search-check']];
  const nav = (cls) => links.map(([k, l, i]) => `<a href="#/publik/${k}" class="pnav ${active === k ? 'on' : ''} ${cls}">${icon(i)}${l}</a>`).join('');
  const u = me();
  return `<div class="min-h-screen flex flex-col">
    <header class="bg-navy text-white sticky top-0 z-[45]">
      <div class="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center gap-4">
        <a href="#/publik">${brand('light')}</a>
        <nav class="hidden md:flex items-center gap-1 ml-6">${nav('')}</nav>
        <div class="ml-auto">${u
          ? `<a href="#/app/dashboard" class="btn btn-sm !h-9 bg-white text-navy hover:bg-ice">${icon('layout-dashboard')}Dashboard</a>`
          : `<a href="#/login" class="btn btn-sm !h-9 bg-white/10 text-white ring-1 ring-white/20 hover:bg-white hover:text-navy">${icon('log-in')}Masuk Pegawai</a>`}</div>
      </div>
      <nav class="md:hidden flex gap-1 overflow-x-auto px-4 pb-3 seg-scroll">${nav('shrink-0')}</nav>
    </header>
    <main class="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-6 py-6 lg:py-8">${content}</main>
    <footer class="border-t border-line bg-white">
      <div class="max-w-7xl mx-auto px-4 lg:px-6 py-5 flex flex-wrap gap-3 justify-between text-[12px] text-slate-500">
        <span>Sistem UMKM Bank Indonesia Siantar · data publik bersifat agregat dan tidak memuat identitas pelaku usaha.</span>
        <span>Canvas prototipe — data contoh</span>
      </div>
    </footer>
  </div>`;
}

/* ---------- login ---------- */
function pageLogin() {
  const perW = DB.wilayah.map((w) => ({ w, n: DB.umkm.filter((u) => u.wilayah === w.id).length })).sort((a, b) => b.n - a.n);
  const max = perW[0].n;
  const demo = DB.users.filter((u) => ['superadmin', 'admin.simalungun', 'admin.siantar'].includes(u.username));
  return `<div class="min-h-screen grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
    <aside class="hidden lg:flex flex-col justify-between bg-navy text-white p-10 xl:p-14">
      ${brand('light')}
      <div class="max-w-md">
        <p class="text-ice text-[11px] font-bold uppercase tracking-[.18em]">KPw Bank Indonesia Pematangsiantar</p>
        <h1 class="mt-3 text-[30px] xl:text-[34px] font-extrabold leading-[1.15]">UMKM binaan, program, dan pengajuan mitra dalam satu sistem.</h1>
        <div class="mt-10">
          <div class="flex items-baseline justify-between text-[11px] text-white/55 uppercase tracking-wider font-bold"><span>UMKM terdata per wilayah kerja</span><span class="text-white">${DB.umkm.length}</span></div>
          <ul class="mt-4 space-y-2.5">${perW.map(({ w, n }) => `
            <li class="grid grid-cols-[120px_1fr_28px] items-center gap-3 text-[12px]">
              <span class="truncate text-white/75">${esc(wShort(w.id))}</span>
              <span class="h-2 rounded-full bg-white/10"><span class="block h-2 rounded-full bg-sky" style="width:${(n / max) * 100}%"></span></span>
              <span class="text-right font-bold tabular-nums">${n}</span></li>`).join('')}</ul>
        </div>
      </div>
      <p class="text-[11px] text-white/45">Canvas prototipe · seluruh angka adalah data contoh</p>
    </aside>
    <main class="flex items-center justify-center p-6 bg-canvas">
      <div class="w-full max-w-sm">
        <div class="lg:hidden mb-8 inline-flex rounded-xl bg-navy px-4 py-3">${brand('light')}</div>
        <h2 class="text-2xl font-extrabold uppercase tracking-wide text-navy">Masuk</h2>
        <p class="mt-1 text-sm text-slate-500">Untuk pegawai dan admin wilayah kerja.</p>
        <form id="login-form" class="mt-7 space-y-4" onsubmit="return App.login(event)">
          <label class="block"><span class="lbl">Nama pengguna</span><input name="username" class="input mt-1.5 h-11" autocomplete="username" required></label>
          <label class="block"><span class="lbl">Kata sandi</span>
            <span class="relative block mt-1.5"><input name="password" type="password" class="input h-11 pr-10" autocomplete="current-password" required>
            <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-navy" onclick="App.togglePw(this)">${icon('eye', 'w-4 h-4')}</button></span></label>
          <p id="login-err" class="hidden text-[13px] text-[#E0524B] font-medium"></p>
          <button class="btn btn-primary w-full justify-center h-11">Masuk ${icon('arrow-right')}</button>
        </form>
        <div class="mt-6 rounded-xl border border-dashed border-sky bg-white p-3.5">
          <p class="lbl">Akun demo · sandi admin123</p>
          <div class="mt-2 divide-y divide-line">${demo.map((d) => `
            <button type="button" class="w-full flex items-center justify-between gap-3 py-2 text-left group" onclick="App.fillDemo('${d.username}')">
              <span><span class="block text-[13px] font-semibold text-navy group-hover:text-ocean">${d.username}</span><span class="block text-[11px] text-slate-500">${d.role}${d.wilayah ? ' · ' + esc(wShort(d.wilayah)) : ' · semua wilayah'}</span></span>
              ${icon('corner-down-left', 'w-4 h-4 text-slate-300 group-hover:text-ocean')}</button>`).join('')}</div>
        </div>
        <div class="mt-8 pt-6 border-t border-line flex flex-col gap-2.5 text-[13px]">
          <a href="#/publik" class="inline-flex items-center gap-2 font-semibold text-ocean hover:text-navy">${icon('globe', 'w-4 h-4')}Lihat portal publik</a>
          <a href="#/publik/daftar" class="inline-flex items-center gap-2 font-semibold text-ocean hover:text-navy">${icon('file-plus-2', 'w-4 h-4')}Daftar sebagai UMKM mitra</a>
        </div>
      </div>
    </main>
  </div>`;
}

/* ---------- router ---------- */
function route() {
  destroyViz(); closeModal(); closeDrawer();
  const parts = (location.hash || '#/').slice(1).split('/').filter(Boolean);
  const root = $('#root');
  const u = me();
  if (parts[0] === 'app') {
    if (!u) { location.hash = '#/login'; return; }
    const page = parts[1] || 'dashboard';
    if (page === 'pengguna' && !isSuper()) { location.hash = '#/app/dashboard'; return; }
    const P = ADMIN_PAGES[page] || ADMIN_PAGES.dashboard;
    root.innerHTML = appLayout(ADMIN_PAGES[page] ? page : 'dashboard', P[0]());
    P[1] && P[1]();
  } else if (parts[0] === 'publik') {
    const page = parts[1] || 'dashboard';
    const P = PUBLIC_PAGES[page] || PUBLIC_PAGES.dashboard;
    root.innerHTML = publicLayout(PUBLIC_PAGES[page] ? page : 'dashboard', P[0]());
    P[1] && P[1]();
  } else if (parts[0] === 'login') {
    if (u) { location.hash = '#/app/dashboard'; return; }
    root.innerHTML = pageLogin();
  } else {
    location.hash = u ? '#/app/dashboard' : '#/login'; return;
  }
  icons();
}
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }

/* ---------- aksi umum ---------- */
const App = {
  closeModal, closeDrawer,
  runConfirm() { const cb = CONFIRM_CB; closeModal(); cb && cb(); },
  side(open) { $('#sidebar').classList.toggle('-translate-x-full', !open); $('#backdrop').classList.toggle('hidden', !open); },
  setPage(key, n, fn) { UI[key].page = n; REFRESH[fn](); },
  setPer(key, v, fn) { UI[key].per = +v; UI[key].page = 1; REFRESH[fn](); },
  togglePw(btn) { const i = btn.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; },
  fillDemo(username) { const f = $('#login-form'); f.username.value = username; f.password.value = 'admin123'; f.password.focus(); },
  login(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const u = DB.users.find((x) => x.username === String(f.get('username')).trim() && x.password === f.get('password'));
    const err = $('#login-err');
    const fail = (m) => { err.textContent = m; err.classList.remove('hidden'); };
    if (!u) return fail('Nama pengguna atau kata sandi salah.'), false;
    if (u.status !== 'Aktif') return fail('Akun ini dinonaktifkan. Hubungi Super Admin.'), false;
    u.lastLogin = nowISO(); save();
    setSession({ uid: u.id });
    UI.dash.wil = '';
    toast('Selamat datang, ' + u.nama.split(' ')[0]);
    location.hash = '#/app/dashboard';
    return false;
  },
  logout() { setSession(null); location.hash = '#/login'; },
  resetData() {
    confirmBox('Kembalikan semua data ke data contoh awal? Perubahan yang Anda buat di canvas ini akan hilang.', () => {
      DB = window.SEED(); save(); toast('Data contoh dipulihkan'); rerender();
    }, 'Pulihkan');
  },
};
const REFRESH = {};
const ADMIN_PAGES = {};
const PUBLIC_PAGES = {};
window.App = App;
