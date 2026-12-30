// PENYARING KONTEN SEKSUAL
// Video lawan bicara diburamkan dulu, diperiksa di perangkat ini, baru ditampilkan.
// Setelah itu diperiksa terus tiap detik (perangkat lambat: paling lama tiap 3 detik). Dua kali berturut-turut terdeteksi: obrolan dihentikan.
const BATAS = 0.6; // makin kecil makin ketat, tapi makin sering salah
const JEDA = 1000; // milidetik antar pemeriksaan
const JEDA_TERLAMA = 3000; // di perangkat lambat, supaya video dan chat tetap lancar
// Mengunduh modelnya (sekitar 5 MB) di internet lambat bisa lama. Itu bukan macet, jadi jangan diulang dari awal.
const BATAS_UNDUH = 120000;
const BATAS_HITUNG = 45000; // ponsel tanpa akselerasi grafis menghitungnya lama sekali
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

export class Pemeriksa {
  // layar      : <video> yang diperiksa
  // berubah    : dipanggil dengan 'periksa' (buram), 'aman' (tampil) atau 'gagal' (tetap buram)
  // terdeteksi : dipanggil saat obrolan harus dihentikan
  constructor({ layar, berubah, terdeteksi }) {
    Object.assign(this, { layar, berubah, terdeteksi });
    this.tunggu = new Map();
    this.nomor = 0;
    this.kecil = Object.assign(document.createElement('canvas'), { width: 224, height: 224 }).getContext('2d', { willReadFrequently: true });
  }

  // Muat modelnya lebih awal, supaya video pertama tidak lama buram.
  siapkan() {
    if (this.pekerja) return;
    this.pekerja = new Worker(new URL('./periksa-worker.js', import.meta.url), { type: 'module' });
    this.modelSiap = new Promise((r) => { this.tandaiSiap = r; });
    this.pekerja.onmessage = ({ data }) => {
      if (data.galat) return this.rusak();
      if (data.siap) return this.tandaiSiap(true);
      this.tunggu.get(data.id)?.(data.skor);
      this.tunggu.delete(data.id);
    };
    this.pekerja.onerror = () => this.rusak();
  }

  // Gagal dimuat: buang, supaya percobaan berikutnya memuat ulang dari awal.
  rusak() {
    this.pekerja?.terminate();
    this.pekerja = null;
    this.tandaiSiap?.(false);
    for (const jawab of this.tunggu.values()) jawab(null);
    this.tunggu.clear();
  }

  // Mengembalikan angka 0 sampai 1, null kalau gagal, atau undefined kalau belum ada gambarnya.
  async skor() {
    this.siapkan();
    const siap = await Promise.race([this.modelSiap, tidur(BATAS_UNDUH).then(() => null)]);
    if (siap === null) this.rusak();
    if (!siap || !this.pekerja) return null;
    if (!this.layar.videoWidth) return undefined; // videonya keburu berganti
    this.kecil.drawImage(this.layar, 0, 0, 224, 224);
    const id = ++this.nomor;
    const jawaban = new Promise((r) => this.tunggu.set(id, r));
    this.pekerja.postMessage({ id, piksel: this.kecil.getImageData(0, 0, 224, 224) });
    const skor = await Promise.race([jawaban, tidur(BATAS_HITUNG).then(() => undefined)]);
    if (skor === undefined) this.rusak(); // macet
    return skor ?? null;
  }

  async mulai() {
    const giliran = (this.giliran = {});
    const masih = () => this.giliran === giliran;
    let bahaya = 0;
    this.berubah('periksa');
    while (masih()) {
      if (document.hidden) { await tidur(300); continue; } // sedang tidak dilihat siapa pun
      if (this.layar.readyState < 2 || !this.layar.videoWidth) { await tidur(150); continue; }
      const mulai = performance.now();
      const skor = await this.skor().catch(() => null);
      const lama = performance.now() - mulai;
      if (!masih()) return;
      if (skor === undefined) { await tidur(150); continue; }
      if (skor === null) { this.berubah('gagal'); await tidur(3000); continue; }
      if (skor < BATAS) {
        // Setelah sempat mencurigakan, harus aman dua kali dulu baru ditampilkan lagi.
        bahaya = Math.max(0, bahaya - 0.5);
        if (!bahaya) this.berubah('aman');
        await tidur(bahaya ? 300 : Math.min(JEDA_TERLAMA, Math.max(JEDA, lama * 8)));
      } else {
        bahaya = Math.ceil(bahaya) + 1;
        this.berubah('periksa');
        if (bahaya >= 2) { this.berhenti(); return this.terdeteksi(); }
        await tidur(300);
      }
    }
  }

  berhenti() { this.giliran = null; }
}
