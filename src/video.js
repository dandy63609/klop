// VIDEO (WebRTC)
// WebRTC adalah fitur bawaan browser untuk mengirim gambar dan suara antar-browser.
// Urutannya: pemanggil mengirim "tawaran", yang lain membalas "jawaban",
// lalu keduanya bertukar "jalur" jaringan sampai tersambung.

// KUALITAS
// Tiga tingkat, dari yang paling tajam ke yang paling ringan. sisi = sisi pendek gambar.
// kbps = batas kiriman: makin besar makin tajam, tapi kuota dan biaya relay ikut naik.
const TINGKAT = [
  { sisi: 1080, fps: 30, kbps: 2000 }, // laptop dan PC
  { sisi: 720, fps: 30, kbps: 1600 }, // ponsel, dan laptop sederhana. Di layar ponsel tetap tajam
  { sisi: 480, fps: 24, kbps: 800 }, // perangkat lemah, atau mode hemat data
];
export const PONSEL = matchMedia('(pointer: coarse)').matches;
const DASAR = { width: { ideal: 640 }, height: { ideal: 480 } };

// Tebakan awal dari kemampuan perangkat. Kalau ternyata masih berat, diturunkan saat berjalan (lihat pantau).
export function tingkatAwal() {
  const memori = navigator.deviceMemory; // Safari dan Firefox tidak menyebutkannya
  let turun = 0;
  try { turun = Number(sessionStorage.getItem('klop-tingkat')) || 0; } catch { /* penyimpanan dimatikan */ }
  if (memori <= 2 || navigator.connection?.saveData) return 2;
  return Math.max(turun, PONSEL || memori <= 4 || navigator.hardwareConcurrency <= 4 ? 1 : 0);
}

// JARAK KAMERA
// Kamera ponsel aslinya 4:3. Kalau diminta ukuran yang tidak dimilikinya, browser memotong gambarnya, dan wajah jadi
// terlihat terlalu dekat. Jadi di ponsel kita minta ukuran asli (resizeMode 'none') yang 4:3, yaitu pandangan terluasnya.
function ukuran(tingkat) {
  const { sisi, fps } = TINGKAT[tingkat];
  if (PONSEL) return { height: { ideal: sisi }, aspectRatio: { min: 1.32, max: 1.35 }, resizeMode: { exact: 'none' }, frameRate: { ideal: fps } };
  return ukuranBebas(tingkat);
}

// 'ideal' berarti "kalau sanggup": kamera yang lebih rendah otomatis memakai ukuran terbaiknya sendiri.
function ukuranBebas(tingkat) {
  const { sisi, fps } = TINGKAT[tingkat];
  return { width: { ideal: Math.round(sisi * (PONSEL ? 4 / 3 : 16 / 9)) }, height: { ideal: sisi }, frameRate: { ideal: fps } };
}
const SUARA = { echoCancellation: true, noiseSuppression: true };
const AWAL_KBPS = 1200; // tanpa ini gambar mulai buram dan baru tajam setelah sekitar 20 detik

// Titip kecepatan awal di keterangan tiap format video. Browser yang tidak mengenalnya akan mengabaikan.
function mulaiTajam(sdp) {
  const titip = `x-google-start-bitrate=${AWAL_KBPS}`;
  return sdp.split(/(?=^m=)/m).map((bagian) => {
    if (!bagian.startsWith('m=video')) return bagian;
    return bagian.replace(/^a=rtpmap:(\d+) (?:VP8|VP9|H264|H265|AV1)\/.*\r\n/gm, (baris, nomor) =>
      bagian.includes(`a=fmtp:${nomor} `) ? baris : `${baris}a=fmtp:${nomor} ${titip}\r\n`)
      .replace(/^(a=rtpmap:(\d+) (?:VP9|H264|H265|AV1)\/[\s\S]*?^a=fmtp:\2 )/gm, `$1${titip};`);
  }).join('');
}

const PESAN_GALAT = {
  NotAllowedError: 'Izin kamera ditolak. Izinkan lewat ikon di samping alamat situs, lalu coba lagi.',
  NotFoundError: 'Kamera atau mikrofon tidak ditemukan.',
  NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu coba lagi.',
};

// Browser bawaan Instagram, TikTok dan sejenisnya sering tidak memberi kamera, dan Google menolak login di sana.
export const DALAM_APLIKASI = /Instagram|FBAN|FBAV|FB_IAB|Line\/|musical_ly|Bytedance|TikTok|; wv\)/i.test(navigator.userAgent);
const BUKA_DI_LUAR = `Browser di dalam aplikasi ini tidak memberi akses kamera. Buka ${location.host} di Chrome atau Safari.`;
const jelaskan = (galat) => (DALAM_APLIKASI && galat.name === 'NotAllowedError' ? BUKA_DI_LUAR : PESAN_GALAT[galat.name] || 'Kamera tidak bisa dinyalakan.');

export class Video {
  // mengalir    : gambar dari teman benar-benar datang
  // macet       : sambungannya putus atau gambarnya tidak datang, perlu dibangun ulang
  // kameraHilang: kamera atau mikrofon sendiri dihentikan ponsel atau aplikasi lain
  // suara       : dipanggil dengan false kalau browser menolak memutar suara sebelum layarnya disentuh
  constructor({ layarAku, layarTeman, periksa, kirimSinyal, tersambung, mengalir, macet, berat, kameraHilang, suara }) {
    Object.assign(this, { layarAku, layarTeman, periksa, kirimSinyal, tersambung, mengalir, macet, berat, kameraHilang, suara });
    // iPhone menjeda video saat ada telepon atau pindah aplikasi, dan tidak melanjutkannya sendiri.
    layarTeman.addEventListener('pause', () => { if (layarTeman.srcObject && !document.hidden) this.putar(); });
    this.nyala = { audio: true, video: true }; // pilihan orangnya. Tetap diingat walau kameranya sempat hilang
    this.tingkat = tingkatAwal();
    this.tingkatTeman = 0;
    this.arah = 'user'; // 'user' = kamera depan, 'environment' = kamera belakang
    this.antrean = Promise.resolve();
  }

  // Kamera dibuka sekali, lalu dipakai terus walau berganti teman ngobrol.
  // Mengembalikan '' kalau berhasil, atau kalimat galat.
  async bukaKamera() {
    this.tutupKamera();
    const izin = (this.izin = {}); // penanda, supaya izin yang terlambat datang diabaikan
    if (!navigator.mediaDevices) return DALAM_APLIKASI ? BUKA_DI_LUAR : 'Browser ini tidak mendukung kamera.';
    try {
      const media = await this.ambilMedia({ facingMode: 'user' }, SUARA);
      if (izin !== this.izin) { media.getTracks().forEach((t) => t.stop()); return 'Kamera dibatalkan.'; }
      this.media = media;
      this.nyala = { audio: true, video: true };
      this.arah = 'user';
      this.awasi(media.getTracks());
      this.tampilkanAku();
      return '';
    } catch (galat) {
      return jelaskan(galat);
    }
  }

  // Telepon masuk, layar terkunci, atau aplikasi lain bisa menghentikan kamera tanpa pemberitahuan apa pun.
  awasi(daftar) {
    for (const track of daftar) {
      track.onended = () => { if (this.media?.getTracks().includes(track)) this.kameraHilang(); };
      track.onmute = () => setTimeout(() => { if (track.muted && !document.hidden && this.media?.getTracks().includes(track)) this.kameraHilang(); }, 3000);
    }
  }

  // false kalau kamera atau mikrofonnya sudah mati, atau tidak mengirim apa-apa.
  sehat() { return Boolean(this.media) && this.media.getTracks().every((t) => t.readyState === 'live' && !t.muted); }

  // Buka lagi kamera dan mikrofon yang terhenti, tanpa memutus obrolan. Mengembalikan '' atau kalimat galat.
  pulihkanMedia() {
    return this.memulihkan ??= (async () => {
      const izin = this.izin;
      if (!izin) return 'Kamera dibatalkan.';
      const lama = this.media;
      this.media = null;
      lama?.getTracks().forEach((t) => t.stop());
      try {
        const media = await this.ambilMedia({ facingMode: this.arah }, SUARA);
        if (izin !== this.izin) { media.getTracks().forEach((t) => t.stop()); return 'Kamera dibatalkan.'; }
        for (const track of media.getTracks()) track.enabled = this.nyala[track.kind];
        this.media = media;
        this.awasi(media.getTracks());
        this.tampilkanAku();
        await Promise.all(media.getTracks().map((t) => (t.kind === 'video' ? this.pengirimVideo : this.pengirimSuara)?.replaceTrack(t).catch(() => {})));
        this.aturKualitas();
        return '';
      } catch (galat) {
        return jelaskan(galat);
      }
    })().finally(() => { this.memulihkan = null; });
  }

  tampilkanAku() {
    this.layarAku.srcObject = this.media;
    // Kamera depan ditampilkan seperti cermin. Kamera belakang tidak, supaya tulisan tidak terbalik.
    this.layarAku.classList.toggle('cermin', this.arah === 'user');
    this.putarAku();
  }

  // iPhone menjeda gambar sendiri setelah telepon atau pindah aplikasi, dan membiarkannya beku.
  putarAku() { if (this.layarAku.srcObject) this.layarAku.play().catch(() => {}); }

  async jumlahKamera() {
    const alat = await navigator.mediaDevices.enumerateDevices().catch(() => []);
    return alat.filter((a) => a.kind === 'videoinput').length;
  }

  // Tukar kamera depan dan belakang, juga di tengah obrolan.
  // Mengembalikan true kalau kameranya benar-benar berganti.
  async balikKamera() {
    const izin = this.izin;
    const lama = this.media?.getVideoTracks()[0];
    if (!lama) return false;
    const idLama = lama.getSettings().deviceId;
    const kamera = (await navigator.mediaDevices.enumerateDevices()).filter((a) => a.kind === 'videoinput');
    const berikutnya = kamera[(kamera.findIndex((a) => a.deviceId === idLama) + 1) % kamera.length];

    const nyala = lama.enabled;
    lama.stop(); // banyak ponsel hanya sanggup membuka satu kamera
    // Ponsel mengenal arah depan/belakang. Laptop dengan dua webcam tidak, jadi pakai alat berikutnya.
    let baru = await this.ambilVideo({ facingMode: { exact: this.arah === 'user' ? 'environment' : 'user' } })
      ?? await this.ambilVideo({ deviceId: { exact: berikutnya?.deviceId } });
    const berhasil = Boolean(baru) && baru.getSettings().deviceId !== idLama;
    baru ??= await this.ambilVideo({ deviceId: { exact: idLama } }); // gagal: kembali ke yang lama
    if (!baru) return false;
    if (izin !== this.izin) { baru.stop(); return false; } // kamera keburu ditutup

    baru.enabled = nyala;
    this.arah = baru.getSettings().facingMode === 'environment' ? 'environment' : 'user';
    this.media.removeTrack(lama);
    this.media.addTrack(baru);
    this.awasi([baru]);
    this.tampilkanAku();
    await this.pengirimVideo?.replaceTrack(baru).catch(() => {}); // ganti gambar tanpa memutus obrolan
    return berhasil;
  }

  async ambilVideo(pilihan) {
    try {
      return (await this.ambilMedia(pilihan)).getVideoTracks()[0];
    } catch { return null; }
  }

  async ambilMedia(pilihan, audio = false) {
    const minta = (besar) => navigator.mediaDevices.getUserMedia({ video: { ...besar, ...pilihan }, audio });
    const media = await minta(ukuran(this.tingkat)).catch((galat) => {
      if (PONSEL && galat.name === 'OverconstrainedError') return minta(ukuranBebas(this.tingkat)); // tidak punya 4:3 asli
      // Sebagian webcam gagal menyala di ukuran besar. Coba lagi dengan ukuran kecil.
      if (['NotReadableError', 'AbortError'].includes(galat.name)) return minta(DASAR);
      throw galat;
    });
    // Sebagian webcam patah-patah di 1080p. Gambar 720p yang mulus lebih enak dilihat.
    const track = media.getVideoTracks()[0];
    const { width, height, frameRate } = track.getSettings();
    if (frameRate < 24 && Math.min(width, height) > 720) {
      await track.applyConstraints({ ...ukuran(1), frameRate: { min: 24, ideal: 30 } }).catch(() => {});
    }
    return media;
  }

  mulai({ pemanggil, ice, relay, putaran }) {
    this.putus();
    if (!this.media) return this.kameraHilang();
    this.putaran = putaran;
    const pc = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: relay ? 'relay' : 'all' });
    this.pc = pc;
    this.periksa.mulai();
    this.batasWaktu = setTimeout(() => this.macet(), 15000);
    this.tingkatTeman = 0;
    this.kirim({ tingkat: this.tingkat }); // supaya teman tidak mengirim gambar yang terlalu berat untukku

    for (const track of this.media.getTracks()) {
      const pengirim = pc.addTrack(track, this.media);
      if (track.kind === 'video') this.pengirimVideo = pengirim;
      else this.pengirimSuara = pengirim;
    }
    // Dipanggil dua kali: untuk suara dan untuk gambar. Memasang ulang aliran yang sama bisa membuat Safari berhenti memutarnya.
    pc.ontrack = (e) => {
      if (pc !== this.pc) return;
      const aliran = e.streams[0] ?? new MediaStream([e.track]);
      if (this.layarTeman.srcObject !== aliran) this.layarTeman.srcObject = aliran;
      this.putar();
    };
    pc.onicecandidate = (e) => { if (e.candidate && pc === this.pc) this.kirim({ jalur: e.candidate }); };
    pc.onconnectionstatechange = () => {
      if (pc !== this.pc) return;
      clearTimeout(this.batasWaktu);
      if (pc.connectionState === 'connected') {
        this.aturKualitas();
        this.putar();
        if (!this.pernah) { this.pernah = true; this.pantau(pc); this.tersambung(); }
        return;
      }
      if (pc.connectionState === 'failed') return this.macet();
      // 'disconnected' sering pulih sendiri dalam beberapa detik. Kalau tidak, jangan ditunggu sampai menyerah.
      this.batasWaktu = setTimeout(() => this.macet(), pc.connectionState === 'disconnected' ? 5000 : 15000);
    };

    if (pemanggil) this.antre(async () => {
      await pc.setLocalDescription(await pc.createOffer());
      this.kirim({ sdp: pc.localDescription });
    });
  }

  // p = penanda sambungan yang ini, supaya sinyal dari sambungan sebelumnya tidak tercampur.
  kirim(isi) { this.kirimSinyal({ ...isi, p: this.putaran }); }

  // Browser ponsel kadang tidak memutar video sendiri walau sudah diminta. Kalau yang ditolak suaranya, putar dulu tanpa suara.
  async putar() {
    const layar = this.layarTeman;
    if (!layar.srcObject) return;
    try {
      layar.muted = false;
      await layar.play();
      this.suara(true);
    } catch (galat) {
      if (galat.name !== 'NotAllowedError' || !layar.srcObject) return; // dibatalkan karena alirannya berganti
      layar.muted = true;
      await layar.play().catch(() => {});
      this.suara(false);
    }
  }

  // true kalau sambungannya hidup, jadi tidak perlu dibangun ulang.
  lancar() { return this.pc?.connectionState === 'connected'; }

  terimaSinyal({ sdp, jalur, tingkat, p }) {
    if (p !== undefined && p !== this.putaran) return;
    if (tingkat !== undefined) {
      this.tingkatTeman = TINGKAT[tingkat] ? tingkat : 0;
      this.aturKualitas();
      return;
    }
    this.antre(async (pc) => {
      // Jalur bisa datang lebih dulu daripada keterangannya. Simpan, jangan dibuang.
      if (jalur) return pc.remoteDescription ? pc.addIceCandidate(jalur) : void this.jalurDini.push(jalur);
      await pc.setRemoteDescription({ type: sdp.type, sdp: mulaiTajam(sdp.sdp) }).catch(() => pc.setRemoteDescription(sdp));
      for (const dini of this.jalurDini.splice(0)) await pc.addIceCandidate(dini).catch(() => {});
      if (sdp.type !== 'offer') return;
      await pc.setLocalDescription(await pc.createAnswer());
      this.kirim({ sdp: pc.localDescription });
    });
  }

  // Sinyal diproses satu per satu sesuai urutan datang.
  antre(kerja) {
    const pc = this.pc;
    if (!pc) return;
    this.antrean = this.antrean
      .then(() => (pc === this.pc ? kerja(pc) : undefined))
      .catch((galat) => { if (pc === this.pc) console.warn('Sinyal video:', galat); });
  }

  // Kirim sebesar yang sanggup diolah kedua perangkat, tidak lebih.
  // Di bawah batas ini, browser menyesuaikan sendiri dengan kecepatan internet.
  async aturKualitas() {
    const pengirim = this.pengirimVideo;
    const atur = pengirim?.getParameters();
    if (!atur?.encodings?.length) return;
    const { sisi, kbps } = TINGKAT[Math.max(this.tingkat, this.tingkatTeman)];
    const { width = sisi, height = sisi } = pengirim.track?.getSettings() ?? {};
    atur.encodings[0].maxBitrate = kbps * 1000;
    atur.encodings[0].scaleResolutionDownBy = Math.max(1, Math.min(width, height) / sisi);
    await pengirim.setParameters(atur).catch(() => {});
  }

  // Tiap 5 detik: apakah perangkat ini keteteran? Kalau 3 kali berturut-turut, turunkan satu tingkat.
  pantau(pc) {
    clearInterval(this.pemantau);
    let kali = 0;
    let beku = 0; // berapa kali berturut-turut tidak ada gambar baru dari teman
    let lalu = null;
    this.pemantau = setInterval(async () => {
      if (document.hidden) { lalu = null; beku = 0; return; }
      const data = [...(await pc.getStats().catch(() => new Map())).values()].filter((d) => d.kind === 'video');
      if (pc !== this.pc) return;
      const keluar = data.find((d) => d.type === 'outbound-rtp');
      const masuk = data.find((d) => d.type === 'inbound-rtp');
      const kini = { tampil: masuk?.framesDecoded ?? 0, buang: masuk?.framesDropped ?? 0 };
      const tampil = kini.tampil - (lalu?.tampil ?? kini.tampil);
      const buang = kini.buang - (lalu?.buang ?? kini.buang);
      beku = lalu && !tampil && !this.temanMati ? beku + 1 : 0;
      lalu = kini;
      if (beku === 1) this.putar();
      if (tampil > 0) this.mengalir();
      if (beku >= 2) { beku = 0; return this.macet(true); }
      if (this.tingkat === TINGKAT.length - 1) return;
      kali = keluar?.qualityLimitationReason === 'cpu' || (tampil > 25 && buang > tampil * .25) ? kali + 1 : 0;
      if (kali >= 3) { kali = 0; this.ringankan(); }
    }, 5000);
  }

  ringankan() {
    this.tingkat = Math.min(this.tingkat + 1, TINGKAT.length - 1);
    try { sessionStorage.setItem('klop-tingkat', this.tingkat); } catch { /* penyimpanan dimatikan */ }
    this.kirim({ tingkat: this.tingkat });
    this.media?.getVideoTracks()[0]?.applyConstraints(ukuran(this.tingkat)).catch(() => {}).then(() => this.aturKualitas());
    this.berat();
  }

  // Nyala/matikan 'audio' atau 'video'. Mengembalikan keadaan barunya.
  ganti(jenis) {
    const track = this.media?.getTracks().find((t) => t.kind === jenis);
    if (!track) return this.nyala[jenis];
    return (this.nyala[jenis] = track.enabled = !track.enabled);
  }

  // Putus dari teman ngobrol. Kamera sendiri tetap menyala.
  putus() {
    this.periksa.berhenti();
    clearTimeout(this.batasWaktu);
    clearInterval(this.pemantau);
    const pc = this.pc;
    this.pc = null;
    this.pernah = false;
    this.jalurDini = [];
    this.pengirimVideo = this.pengirimSuara = null;
    pc?.close();
    this.antrean = Promise.resolve(); // sambungan yang sudah ditutup bisa menggantung selamanya
    this.layarTeman.srcObject = null;
  }

  // Matikan semuanya, lampu kamera ikut mati.
  tutupKamera() {
    this.putus();
    this.izin = null;
    this.media?.getTracks().forEach((t) => t.stop());
    this.media = null;
    this.layarAku.srcObject = null;
  }
}
