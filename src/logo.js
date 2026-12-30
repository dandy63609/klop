// LOGO KAMPUS
// Gambarnya diambil lewat /logo/<kunci>.png (lihat worker/index.js).
// Kalau tidak ada, tampil lencana berisi inisial.
import { daftarKampus } from '../shared/kampus.js';

// Hanya kampus di daftar utama yang logonya sudah dicek. Yang lain langsung memakai inisial.
const BERLOGO = new Set(daftarKampus.map((k) => k.kunci));
export function buatLogo(kampus, { tunda = false } = {}) {
  const wadah = document.createElement('span');
  wadah.className = 'logo-kampus';
  wadah.setAttribute('aria-hidden', 'true');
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
