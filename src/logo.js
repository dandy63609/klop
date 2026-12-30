// LOGO KAMPUS & LENCANA VERIFIKASI
// Gambarnya diambil lewat /logo/<kunci>.png (lihat worker/index.js).
// Kalau tidak ada, tampil lencana berisi inisial. Tamu memakai ikon orang biasa.
import { daftarKampus } from '../shared/kampus.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(viewBox, isi) {
  const el = document.createElementNS(SVG_NS, 'svg');
  el.setAttribute('viewBox', viewBox);
  el.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of isi) {
    const anak = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) anak.setAttribute(k, v);
    el.append(anak);
  }
  return el;
}

// Hanya kampus di daftar utama yang logonya sudah dicek. Yang lain langsung memakai inisial.
const BERLOGO = new Set(daftarKampus.map((k) => k.kunci));
export function buatLogo(kampus, { tunda = false } = {}) {
  const wadah = document.createElement('span');
  wadah.className = 'logo-kampus';
  wadah.setAttribute('aria-hidden', 'true');
  if (!kampus || kampus.kunci === 'tamu') {
    wadah.classList.add('tamu');
    wadah.append(svg('0 0 24 24', [
      ['circle', { cx: '12', cy: '8.5', r: '3.5' }],
      ['path', { d: 'M5.5 19a6.5 6.5 0 0 1 13 0' }],
    ]));
    if (tunda) wadah.pasang = () => {};
    return wadah;
  }
  const inisial = kampus.singkat || kampus.lengkap.split(/\s+/).map((kata) => kata[0]).join('');
  wadah.textContent = inisial.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();

  const pasang = () => {
    if (!BERLOGO.has(kampus.kunci)) return;
    const img = new Image();
    img.alt = '';
    img.onload = () => wadah.replaceChildren(img);
    img.src = `/logo/${kampus.kunci}.png`;
  };
  if (tunda) wadah.pasang = pasang;
  else pasang();
  return wadah;
}

// Lencana centang biru untuk akun yang sudah memverifikasi email kampusnya.
export function buatLencanaVerifikasi(teks = '') {
  const wadah = document.createElement('span');
  wadah.className = teks ? 'lencana-verifikasi teks' : 'lencana-verifikasi';
  wadah.title = 'Akun kampus terverifikasi';
  wadah.setAttribute('aria-label', teks || 'Terverifikasi');
  wadah.append(svg('0 0 24 24', [
    ['path', { class: 'isi', d: 'M12 2.2l2.3 1.7 2.8-.2 1.3 2.5 2.5 1.3-.2 2.8 1.7 2.3-1.7 2.3.2 2.8-2.5 1.3-1.3 2.5-2.8-.2L12 21.8l-2.3-1.7-2.8.2-1.3-2.5-2.5-1.3.2-2.8-1.7-2.3 1.7-2.3-.2-2.8 2.5-1.3 1.3-2.5 2.8.2L12 2.2z' }],
    ['path', { class: 'centang-ikon', d: 'M8.6 12.3l2.3 2.3 4.7-5' }],
  ]));
  if (teks) {
    const label = document.createElement('span');
    label.textContent = teks;
    wadah.append(label);
  }
  return wadah;
}
