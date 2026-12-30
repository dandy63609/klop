// DROPDOWN KAMPUS YANG BISA DIKETIK
import { cariKampus } from '../shared/kampus.js';
import { buatLogo } from './logo.js';

export function pilihKampus({ input, daftar, tanda, berubah }) {
  let terpilih = null;
  let hasil = [];
  let baris = []; // baris kampus saja, tanpa baris keterangan
  let sorot = -1;

  // Logo baru dimuat saat barisnya terlihat, supaya hemat kuota.
  const pengamat = new IntersectionObserver((baris) => {
    for (const b of baris) {
      if (!b.isIntersecting) continue;
      pengamat.unobserve(b.target);
      b.target.querySelector('.logo-kampus').pasang();
    }
  }, { root: daftar });

  function pilih(kampus, manual = true) {
    terpilih = kampus;
    input.value = kampus ? kampus.lengkap : '';
    tanda.replaceChildren(...(kampus ? [buatLogo(kampus)] : []));
    tutup();
    berubah(kampus, manual);
  }

  function buka(tulisan) {
    pengamat.disconnect();
    hasil = cariKampus(tulisan);
    daftar.replaceChildren(...hasil.map((k, i) => {
      const li = document.createElement('li');
      li.id = 'kampus-' + i;
      li.role = 'option';
      li.ariaSelected = String(k.kunci === terpilih?.kunci);
      const teks = document.createElement('span');
      const singkat = document.createElement('strong');
      singkat.textContent = k.singkat || k.lengkap;
      teks.append(singkat, (k.singkat ? k.lengkap : '') + (k.lama ? ' (nama lama)' : ''));
      li.append(buatLogo(k, { tunda: true }), teks);
      li.addEventListener('click', () => pilih(k));
      return li;
    }));
    if (!hasil.length) {
      const li = document.createElement('li');
      li.className = 'kosong';
      li.textContent = 'Tidak ada di daftar? Kosongkan saja, lalu isi email kampusmu.';
      li.addEventListener('click', () => { input.value = ''; input.blur(); });
      daftar.append(li);
    }
    // Ribuan kampus tidak ditampilkan sekaligus, supaya tetap ringan di ponsel.
    if (hasil.length && (!tulisan.trim() || hasil.length >= 60)) {
      const li = document.createElement('li');
      li.className = 'kosong';
      li.textContent = tulisan.trim() ? 'Masih banyak. Ketik namanya lebih lengkap.' : 'Kampusmu belum terlihat? Ketik namanya, semua kampus di Indonesia bisa dicari.';
      if (tulisan.trim()) daftar.append(li); else daftar.prepend(li);
    }
    daftar.hidden = false;
    daftar.scrollTop = 0;
    input.ariaExpanded = 'true';
    baris = [...daftar.children].filter((li) => li.role === 'option');
    baris.forEach((li) => pengamat.observe(li));
    sorotKe(tulisan && hasil.length ? 0 : -1);
  }

  function tutup() {
    daftar.hidden = true;
    input.ariaExpanded = 'false';
    sorotKe(-1);
  }

  function sorotKe(i) {
    baris[sorot]?.classList.remove('sorot');
    sorot = i;
    if (i < 0) return input.removeAttribute('aria-activedescendant');
    baris[i].classList.add('sorot');
    baris[i].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', 'kampus-' + i);
  }

  input.addEventListener('focus', () => { input.select(); buka(''); });
  input.addEventListener('click', () => { if (daftar.hidden) buka(''); });
  input.addEventListener('input', () => buka(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (daftar.hidden) return buka('');
      if (hasil.length) sorotKe((sorot + (e.key === 'ArrowDown' ? 1 : -1) + hasil.length) % hasil.length);
    }
    if (e.key === 'Enter' && !daftar.hidden) {
      e.preventDefault();
      if (hasil[sorot]) pilih(hasil[sorot]);
    }
    // Escape menutup daftarnya dulu, bukan seluruh jendela masuk.
    if (e.key === 'Escape' && !daftar.hidden) { e.preventDefault(); tutup(); }
  });
  // Klik pada daftar tidak boleh menghilangkan fokus dari kotak ketik.
  daftar.addEventListener('mousedown', (e) => e.preventDefault());
  input.addEventListener('blur', () => {
    if (!input.value.trim()) { if (terpilih) pilih(null); }
    else input.value = terpilih ? terpilih.lengkap : '';
    tutup();
  });

  // Daftar lengkapnya baru selesai diunduh: perbarui hasil yang sedang terbuka.
  const segarkan = () => { if (!daftar.hidden) buka(input.value === terpilih?.lengkap ? '' : input.value); };
  return { pilih, segarkan, nilai: () => terpilih };
}
