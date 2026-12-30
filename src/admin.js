// HALAMAN ADMIN (/admin)
// Melihat laporan dan memblokir orang. Kode admin hanya diingat selama tab ini terbuka.
import { buatLencanaVerifikasi, buatLogo } from './logo.js';

const $ = (id) => document.getElementById(id);
let kode = sessionStorage.getItem('kode') ?? '';
let sibuk = false;

// textContent dipakai supaya tulisan dari orang lain tidak pernah dianggap HTML.
function elemen(tag, kelas, teks = '') {
  const el = document.createElement(tag);
  el.className = kelas;
  el.textContent = teks;
  return el;
}
const waktu = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

// Kirim perintah ke server, lalu gambar ulang halaman dari jawabannya.
async function minta(aksi, isi = {}) {
  if (sibuk) return;
  sibuk = true;
  try {
    const jawab = await fetch('/api/admin', { method: 'POST', body: JSON.stringify({ kode, aksi, ...isi }) });
    const data = await jawab.json();
    if (jawab.status === 401 || (!jawab.ok && $('isi').hidden)) return keluar(data.galat);
    $('galat').textContent = jawab.ok ? '' : data.galat;
    if (!jawab.ok) return;
    sessionStorage.setItem('kode', kode);
    gambar(data);
    return true;
  } catch {
    $($('isi').hidden ? 'galat-kode' : 'galat').textContent = 'Server tidak bisa dihubungi. Coba lagi.';
  } finally { sibuk = false; }
}

function keluar(galat = '') {
  kode = '';
  sessionStorage.removeItem('kode');
  $('dilaporkan').replaceChildren();
  $('diblokir').replaceChildren();
  $('ditinjau').replaceChildren();
  $('isi').hidden = true;
  $('masuk').hidden = false;
  $('galat-kode').textContent = galat;
}

function gambar(data) {
  $('masuk').hidden = true;
  $('isi').hidden = false;
  $('angka').textContent = `${data.online} online, ${data.ngobrol} sedang ngobrol`;
  $('j1').textContent = data.dilaporkan.length ? `Perlu ditinjau (${data.dilaporkan.length})` : 'Perlu ditinjau';

  const terbuka = new Set([...document.querySelectorAll('details[open]')].map((d) => d.dataset.email));
  isi('dilaporkan', data.dilaporkan.map((o) => {
    const li = kartu(o, `${o.laporan.length} laporan dari ${o.pelapor} orang`);
    if (o.blokir) li.append(elemen('p', 'tanda', teksBlokir(o.blokir)));

    const rincian = elemen('details', '');
    rincian.dataset.email = o.email;
    rincian.open = terbuka.has(o.email);
    const hitung = {};
    for (const l of o.laporan) hitung[l.alasan] = (hitung[l.alasan] ?? 0) + 1;
    rincian.append(elemen('summary', '', Object.entries(hitung).map(([a, n]) => (n > 1 ? `${a} (${n})` : a)).join(', ')));
    for (const l of o.laporan) rincian.append(elemen('p', '', `${waktu(l.waktu)}: ${l.alasan}, dari ${l.pelapor}`), tombolBatal(l.pelapor, o.email));

    li.append(rincian, tombol([
      ['Blokir 7 hari', () => minta('blokir', { email: o.email, hari: 7 })],
      ['Blokir permanen', () => confirm(`Blokir ${o.email} selamanya?`) && minta('blokir', { email: o.email, hari: 0 })],
      ['Abaikan', () => minta('abaikan', { email: o.email })],
    ]));
    return li;
  }), 'Tidak ada laporan baru.');

  isi('diblokir', data.diblokir.map((b) => {
    const li = kartu(b, teksBlokir(b));
    li.append(tombol([['Buka blokir', () => confirm(`Izinkan ${b.email} masuk lagi?`) && minta('buka', { email: b.email })]]));
    return li;
  }), 'Belum ada yang diblokir.');

  isi('ditinjau', data.ditinjau.map((l) => {
    const li = kartu({ email: l.terlapor, kampus: l.kampus }, `${l.status === 'ditindak' ? 'Diblokir' : 'Diabaikan'}. ${waktu(l.waktu)}: ${l.alasan}, dari ${l.pelapor}`);
    li.append(tombolBatal(l.pelapor, l.terlapor));
    return li;
  }), 'Belum ada laporan yang selesai ditinjau.');
}

// Membatalkan laporan membuat keduanya bisa dipertemukan lagi.
function tombolBatal(pelapor, email) {
  const tanya = `Batalkan semua laporan antara ${pelapor} dan ${email}? Keduanya bisa dipertemukan lagi. Pastikan pelapor tidak keberatan.`;
  return tombol([['Batalkan laporan', () => confirm(tanya) && minta('batal', { email, pelapor })]]);
}

function isi(id, daftar, kosong) { $(id).replaceChildren(...(daftar.length ? daftar : [elemen('li', 'kosong', kosong)])); }

function kartu({ email, kampus }, keterangan) {
  const li = elemen('li', 'kaca kotak');
  const kepala = elemen('div', 'kepala');
  const teks = elemen('div', '');
  const judul = elemen('strong', '', email);
  if (kampus && kampus.kunci !== 'tamu') judul.append(' ', buatLencanaVerifikasi());
  teks.append(judul, elemen('span', '', keterangan));
  kepala.append(buatLogo(kampus), teks);
  li.append(kepala);
  return li;
}

function tombol(daftar) {
  const wadah = elemen('div', 'aksi');
  wadah.append(...daftar.map(([nama, kerja]) => {
    const b = elemen('button', '', nama);
    b.addEventListener('click', kerja);
    return b;
  }));
  return wadah;
}

function teksBlokir({ sampai, oleh }) {
  const siapa = oleh === 'otomatis' ? 'Ditangguhkan otomatis' : 'Diblokir admin';
  return sampai ? `${siapa} sampai ${waktu(sampai)}` : `${siapa} secara permanen`;
}

$('form-kode').addEventListener('submit', (e) => {
  e.preventDefault();
  kode = $('kode').value;
  $('kode').value = '';
  minta('lihat');
});
$('form-blokir').addEventListener('submit', async (e) => {
  e.preventDefault();
  const hari = Number($('hari').value);
  if (!hari && !confirm(`Blokir ${$('email').value} selamanya?`)) return;
  if (await minta('blokir', { email: $('email').value, hari })) $('email').value = '';
});
$('form-hapus').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('email-hapus').value;
  if (!confirm(`Hapus semua laporan dan blokir yang menyangkut ${email}? Ini tidak bisa dibatalkan. Kalau sedang diblokir, orang ini bisa masuk lagi.`)) return;
  if (await minta('hapus', { email })) $('email-hapus').value = '';
});
$('keluar').addEventListener('click', () => keluar());

if (kode) minta('lihat');
setInterval(() => { if (kode && !$('isi').hidden && !document.hidden) minta('lihat'); }, 20000);
