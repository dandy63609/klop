// GERAK
// Semua animasi di sini hanya memindahkan (transform), membesarkan, atau memudarkan (opacity).
// Itu tugas kartu grafis, jadi tetap mulus walau videonya sedang berjalan. Tiap gerakan main sekali lalu selesai.
const kurangi = matchMedia('(prefers-reduced-motion: reduce)');
export const HALUS = 'cubic-bezier(.23, 1, .32, 1)'; // cepat di awal, lembut di akhir

// Mainkan satu gerakan. Orang yang memilih "kurangi gerakan" di ponselnya hanya melihat pudaran.
export function gerak(el, langkah, lama, ease = HALUS) {
  if (document.hidden || !el.animate) return null;
  if (kurangi.matches) langkah = langkah.map(({ opacity = 1 }) => ({ opacity }));
  return el.animate(langkah, { duration: lama, easing: ease });
}

// Muncul sambil naik sedikit
export const naik = (el, jarak = 8, lama = 200) => gerak(el, [{ opacity: 0, transform: `translateY(${jarak}px)` }, { opacity: 1, transform: 'none' }], lama);

// Angka bergulir seperti penghitung: yang lama naik keluar, yang baru masuk dari bawah.
export function gulir(el, teks) {
  teks = String(teks);
  if (el.dataset.nilai === teks) return;
  const lama = el.dataset.nilai;
  el.dataset.nilai = teks;
  if (!teks) return el.replaceChildren();
  const baru = Object.assign(document.createElement('span'), { textContent: teks });
  el.replaceChildren(baru);
  if (!lama || !el.offsetWidth) return;
  const pergi = Object.assign(document.createElement('span'), { textContent: lama, className: 'pergi', ariaHidden: 'true' });
  el.append(pergi);
  gerak(baru, [{ opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none' }], 280);
  const keluar = gerak(pergi, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-100%)' }], 280);
  if (keluar) keluar.finished.then(() => pergi.remove(), () => pergi.remove());
  else pergi.remove();
}

// Kartu penutup berbalik ke samping dan memperlihatkan videonya.
// Yang berbalik hanya salinan kartunya. Penutup aslinya sudah diatur lebih dulu, jadi kalau
// pemeriksa keamanan menemukan sesuatu, videonya tetap langsung tertutup.
export function balikKartu(kartu) {
  if (document.hidden || !kartu.offsetWidth) return;
  const salinan = kartu.cloneNode(true);
  salinan.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  salinan.querySelectorAll('[role]').forEach((el) => el.removeAttribute('role'));
  salinan.ariaHidden = 'true';
  salinan.classList.add('salinan');
  salinan.style.background = getComputedStyle(kartu).backgroundColor;
  kartu.after(salinan);
  const main = gerak(salinan, [
    { opacity: 1, transform: 'perspective(800px) rotateY(0deg)' },
    { opacity: 1, transform: 'perspective(800px) rotateY(66deg)', offset: .7 },
    { opacity: 0, transform: 'perspective(800px) rotateY(90deg)' },
  ], 500, 'cubic-bezier(.45, 0, .25, 1)');
  if (main) main.finished.then(() => salinan.remove(), () => salinan.remove());
  else salinan.remove();
}
