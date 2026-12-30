// SERVER
// Setiap pengguna punya satu WebSocket ke satu ruang tunggu bernama "Lobi".
// Lobi memasangkan dua orang, lalu meneruskan pesan di antara mereka.
// Obrolan anonim: yang dikirim ke teman ngobrol hanya kampus, bukan email.
// Isi obrolan tidak pernah disimpan.
// Video tidak lewat server ini. Server hanya membantu dua browser saling menemukan.
import { DurableObject } from 'cloudflare:workers';
import { daftarKampus, KAMPUS_TAMU, kampusDariEmail, kampusTampil, pasangLengkap, tanpaDomain } from '../shared/kampus.js';
import * as lengkap from '../shared/kampus-lengkap.js';
import { periksaTiket } from './google.js';
import { kirimKode } from './resend.js';
import { adaTurnstile, pastikanManusia } from './turnstile.js';

pasangLengkap(lengkap);

// Koneksi yang putus sebentar (sinyal hilang, pindah dari WiFi ke data) tidak langsung mengakhiri obrolan.
const TAHAN = 20000; // selama ini temannya menunggu
const JEDA_ULANG = 30000; // orang yang baru saja berpisah tidak langsung dipertemukan lagi
const SIMPAN_RIWAYAT = 600000; // selama ini orang masih bisa melapor setelah koneksinya putus
const DIAM = 70000; // yang selama ini tidak terdengar dianggap sudah pergi, jadi tidak dipasangkan

// Penangguhan otomatis: kalau 3 orang berbeda melapor dalam 7 hari, orang itu ditangguhkan 3 hari
// sambil menunggu ditinjau di halaman /admin.
const BATAS_PELAPOR = 3;
const RENTANG_HARI = 7;
const TANGGUH_HARI = 3;

// Tertulis juga di aturan.html. Kalau angka atau alamat ini diganti, ganti juga di sana.
const KONTAK = 'dandy.adya2006@gmail.com';
const SIMPAN_HARI = 180; // laporan dan blokir yang sudah selesai dihapus setelah ini
const SEHARI = 86400000;

// Kode masuk lewat email
const KODE_MENIT = 10; // lama berlaku
const KODE_SALAH = 5; // paling banyak salah ketik per kode
const INGAT_HARI = 30; // setelah terbukti, perangkat itu tidak perlu kode lagi selama ini

const ALASAN = ['Konten seksual', 'Pelecehan atau ancaman', 'Bukan mahasiswa', 'Penipuan atau promosi'];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const logo = url.pathname.match(/^\/logo\/([a-z0-9-]{1,40})\.png$/);
    if (logo) return ambilLogo(logo[1]);
    if (url.pathname === '/api/masuk') return Response.json(caraMasuk(env), { headers: { 'Cache-Control': 'no-store' } });
    if (url.pathname === '/api/kode') return mintaKode(request, env, ctx);
    if (url.pathname === '/api/admin') return kelola(request, env, ctx);
    if (url.pathname !== '/ws') return new Response('Tidak ditemukan', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Butuh WebSocket', { status: 426 });

    // Tolak situs lain yang mencoba memakai server ini.
    if (dariSitusLain(request)) return new Response('Ditolak', { status: 403 });

    // Satu Lobi cukup untuk uji coba. Kalau sudah ramai, bagi per wilayah.
    return ctx.exports.Lobi.getByName('utama').fetch(request);
  },
};

function dariSitusLain(request) {
  const asal = request.headers.get('Origin');
  return !URL.canParse(asal) || new URL(asal).host !== new URL(request.url).host;
}

// Cara masuk, diatur lewat .env:
// - GOOGLE_CLIENT_ID diisi: email dipastikan lewat akun Google.
// - RESEND_API_KEY dan EMAIL_PENGIRIM diisi: email dipastikan lewat kode 6 angka.
// - Keduanya kosong: email hanya diketik, tidak dipastikan (untuk uji coba saja).
// - TEST_CODE = tanpa-kode: siapa pun yang punya email kampus boleh masuk. Hanya berlaku kalau emailnya dipastikan.
function caraMasuk(env) {
  const google = /^[\w-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID ?? '') ? env.GOOGLE_CLIENT_ID : null;
  const email = /^re_\w+$/.test(env.RESEND_API_KEY ?? '') && /^[^@\s<>]+@[^@\s<>]+\.[a-z]+$/i.test(env.EMAIL_PENGIRIM ?? '');
  return { google, email, kode: !((google || email) && env.TEST_CODE === 'tanpa-kode') };
}

const balas = (isi, status = 200) => Response.json(isi, { status, headers: { 'Cache-Control': 'no-store' } });
const alamatIp = (request) => request.headers.get('CF-Connecting-IP') ?? 'lokal';

async function bacaIsi(request) {
  const teks = await request.text();
  let data = null;
  try { if (teks.length < 2000) data = JSON.parse(teks); } catch { /* bukan JSON */ }
  return data && typeof data === 'object' ? data : null;
}

// Tombol "Kirim kode"
async function mintaKode(request, env, ctx) {
  if (request.method !== 'POST' || dariSitusLain(request)) return balas({ galat: 'Ditolak.' }, 403);
  const data = await bacaIsi(request);
  if (!data || !caraMasuk(env).email) return balas({ galat: 'Kode email belum aktif.' }, 400);
  const galat = await ctx.exports.Lobi.getByName('utama').mintaKode(data, alamatIp(request));
  return balas({ galat }, galat ? 400 : 200);
}

// Pintu untuk halaman /admin. Kodenya diperiksa di dalam Lobi.
async function kelola(request, env, ctx) {
  if (request.method !== 'POST' || dariSitusLain(request)) return balas({ galat: 'Ditolak.' }, 403);
  if (!(env.ADMIN_CODE?.length >= 12)) return balas({ galat: 'Isi ADMIN_CODE di file .env dulu, minimal 12 huruf.' }, 503);
  const data = await bacaIsi(request);
  if (!data) return balas({ galat: 'Permintaan tidak dikenal.' }, 400);
  const hasil = await ctx.exports.Lobi.getByName('utama').kelola(data, alamatIp(request));
  return balas(hasil, hasil.status ?? 200);
}

// Logo diambil dari ikon situs resmi tiap kampus.
// Punya gambar yang lebih bagus? Simpan sebagai public/logo/<kunci>.png, dan itu yang dipakai.
// Daftar ini untuk kampus yang ikon situs utamanya kosong, buram, atau salah.
// umg dan unwira: situs utamanya menampilkan logo judi online (kemungkinan diretas), jadi pakai situs PMB.
const SITUS_LOGO = {
  umg: 'pmb.umg.ac.id', unwira: 'pmb.unwira.ac.id',
  unesa: 'www.unesa.ac.id', umy: 'www.umy.ac.id', unsur: 'www.unsur.ac.id', untagsmg: 'www.untagsmg.ac.id',
  upi: 'pmb.upi.edu', unsada: 'pmb.unsada.ac.id', uisi: 'pmb.uisi.ac.id', unhi: 'pmb.unhi.ac.id',
  'untag-smd': 'pmb.untag-smd.ac.id', wicida: 'pmb.wicida.ac.id', unisan: 'pmb.unisan.ac.id', methodist: 'pmb.methodist.ac.id',
  polinema: 'siakad.polinema.ac.id', 'uika-bogor': 'siakad.uika-bogor.ac.id', unkriswina: 'siakad.unkriswina.ac.id',
  undipa: 'admisi.undipa.ac.id', 'unu-jogja': 'admisi.unu-jogja.ac.id', gontor: 'unida.gontor.ac.id',
  budiluhur: 'repository.budiluhur.ac.id', kalbis: 'library.kalbis.ac.id', paramadina: 'library.paramadina.ac.id',
  'uin-malang': 'library.uin-malang.ac.id', unisayogya: 'lib.unisayogya.ac.id', unisnu: 'ejournal.unisnu.ac.id',
  'stikom-bali': 'elearning.stikom-bali.ac.id', unimed: 'fe.unimed.ac.id',
};

async function ambilLogo(kunci) {
  // Hanya kampus di daftar. Kampus lain memakai inisial, karena ikonnya belum pernah dicek.
  const situs = SITUS_LOGO[kunci] ?? daftarKampus.find((k) => k.kunci === kunci)?.domain;
  const alamat = `https://www.google.com/s2/favicons?domain=${situs}&sz=128`;
  const jawab = situs && await fetch(alamat, { cf: { cacheEverything: true, cacheTtl: 2592000 } }).catch(() => null);
  if (!jawab?.ok || !jawab.headers.get('Content-Type')?.startsWith('image/')) {
    return new Response('Tidak ada logo', { status: 404, headers: { 'Cache-Control': 'public, max-age=86400' } });
  }
  return new Response(jawab.body, {
    headers: {
      'Content-Type': jawab.headers.get('Content-Type'),
      'Cache-Control': 'public, max-age=2592000', // disimpan browser 30 hari
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export class Lobi extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS laporan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waktu TEXT NOT NULL, pelapor TEXT NOT NULL, terlapor TEXT NOT NULL, alasan TEXT NOT NULL
    )`);
    // Status laporan: 'baru', 'ditindak' (berujung blokir), 'abaikan', atau 'batal' (keduanya boleh bertemu lagi).
    const kolom = ctx.storage.sql.exec('PRAGMA table_info(laporan)').toArray();
    if (!kolom.some((k) => k.name === 'status')) ctx.storage.sql.exec("ALTER TABLE laporan ADD COLUMN status TEXT NOT NULL DEFAULT 'baru'");
    // sampai = NULL berarti permanen. oleh = 'otomatis' atau 'admin'.
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS blokir (email TEXT PRIMARY KEY, mulai TEXT NOT NULL, sampai TEXT, oleh TEXT NOT NULL)');
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS salah_kode (ip TEXT PRIMARY KEY, jumlah INTEGER NOT NULL, mulai INTEGER NOT NULL)');
    // Kode email. Alamat email dan IP disamarkan (lihat samar), jadi tidak bisa dibaca dari sini.
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS kode_email (siapa TEXT PRIMARY KEY, kode TEXT NOT NULL, dibuat INTEGER NOT NULL, salah INTEGER NOT NULL)');
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS jatah (siapa TEXT PRIMARY KEY, jumlah INTEGER NOT NULL, mulai INTEGER NOT NULL)');
    // Kunci acak buatan server sendiri, untuk menyamarkan data dan menandatangani tanda pengenal.
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS rahasia (id INTEGER PRIMARY KEY, nilai TEXT NOT NULL)');
    ctx.storage.sql.exec('INSERT OR IGNORE INTO rahasia VALUES (1, ?)', crypto.randomUUID() + crypto.randomUUID());
    this.mengirim = new Set();
    this.riwayatLalu = new Map(); // email -> { riwayat, pada }: supaya tetap bisa melapor setelah koneksinya putus. Hanya di memori.
    this.ditahan = new Map(); // obrolan yang menunggu orangnya menyambung lagi: 'sesi|email' -> { aku, timer }
    // Bersih-bersih sekali sehari (lihat alarm).
    ctx.blockConcurrencyWhile(async () => { if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + SEHARI); });
    // Balas "ping" tanpa membangunkan server, supaya hemat.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  // Koneksi baru. Data tiap orang ditempel pada WebSocket-nya sendiri.
  fetch(request) {
    const [klien, server] = Object.values(new WebSocketPair());
    const id = crypto.randomUUID();
    this.ctx.acceptWebSocket(server, [id]);
    server.serializeAttachment({ id, status: 'tamu', salah: 0, situs: new URL(request.url).hostname, lokal: ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname) });
    return new Response(null, { status: 101, webSocket: klien });
  }

  // Hapus data lama, supaya sesuai janji di halaman /aturan.
  async alarm() {
    this.sql('DELETE FROM laporan WHERE waktu < ?', hariLagi(-SIMPAN_HARI));
    this.sql('DELETE FROM blokir WHERE sampai < ?', hariLagi(-SIMPAN_HARI)); // yang permanen tidak ikut
    this.sql('DELETE FROM kode_email WHERE dibuat < ?', Date.now() - KODE_MENIT * 60000);
    this.sql('DELETE FROM jatah WHERE mulai < ?', Date.now() - SEHARI);
    this.sql('DELETE FROM salah_kode WHERE mulai < ?', Date.now() - SEHARI);
    await this.ctx.storage.setAlarm(Date.now() + SEHARI);
  }

  webSocketMessage(ws, mentah) {
    if (typeof mentah !== 'string' || mentah.length > 20000) return;
    let data;
    try { data = JSON.parse(mentah); } catch { return; }
    if (!data || typeof data !== 'object') return;

    const aku = ws.deserializeAttachment();
    if (aku.status === 'tamu') return data.jenis === 'masuk' ? this.masuk(ws, aku, data) : undefined;

    if (data.jenis === 'cari') {
      if (this.perluCekManusia(aku)) return this.kirim(ws, { jenis: 'cekManusia', kunci: this.env.TURNSTILE_SITE_KEY });
      return this.cari(ws, Number.isInteger(data.nomor) ? data.nomor : undefined);
    }
    if (data.jenis === 'manusia') return this.manusia(ws, aku, data.token);
    if (data.jenis === 'berhenti') this.berhenti(ws);
    if (data.jenis === 'pesan') this.pesan(ws, data.teks);
    if (data.jenis === 'topik') this.topik(ws, data.nomor);
    if (data.jenis === 'lapor') this.lapor(ws, data.alasan, data.sesi);
    if (data.jenis === 'sinyal') this.sinyal(ws, data.isi, data.sesi);
    if (data.jenis === 'mintaVideo') return this.ulangVideo(ws, data.sesi);
  }

  webSocketClose(ws, kode) { this.pergi(ws, kode); }
  webSocketError(ws) { this.pergi(ws, 1006); }

  // ---------- Aksi ----------

  async masuk(ws, aku, data) {
    const modeTamu = data.tamu === true;
    let email = '';
    let kampus = null;
    let terverifikasi = false;
    let gender = null;
    let ingat = null;
    let ingatTamu = null;

    if (modeTamu) {
      email = (await this.bacaPengenalTamu(data.tiketTamu)) ?? `tamu:${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
      kampus = KAMPUS_TAMU;
      ingatTamu = await this.buatPengenalTamu(email);
    } else {
      const cara = caraMasuk(this.env);
      email = rapikanEmail(data.email);
      let tiket = {};
      const dipastikan = Boolean(cara.google || cara.email);
      const punyaGenderAtauPengenal = Boolean(genderSah(data.gender) || (typeof data.tiket === 'string' && data.tiket.startsWith('klop.')));
      if (dipastikan && data.dewasa === true && punyaGenderAtauPengenal && (!cara.kode || data.kode === this.env.TEST_CODE)) {
        if (aku.memeriksa) return; // satu pemeriksaan sekali waktu
        this.ubah(ws, { memeriksa: true });
        tiket = await this.pastikan(data, cara);
        email = rapikanEmail(tiket.email);
        aku.memeriksa = false;
        this.ubah(ws, { memeriksa: false });
      }
      gender = genderSah(data.gender) ?? genderSah(tiket.gender);
      kampus = email.length <= 120 ? kampusTampil(email, String(data.kampus ?? '')) : null;

      let gagal = '';
      if (cara.kode && (!this.env.TEST_CODE || this.env.TEST_CODE === 'tanpa-kode')) gagal = 'Server belum punya kode uji coba.';
      else if (cara.kode && data.kode !== this.env.TEST_CODE) gagal = 'Kode uji coba salah.';
      else if (data.dewasa !== true) gagal = 'Kamu harus berumur 18 tahun atau lebih.';
      else if (!gender) gagal = 'Pilih jenis kelaminmu dulu.';
      else if (tiket.gagal) gagal = tiket.gagal;
      else if (!kampus) gagal = dipastikan ? `${email} bukan email kampus. Pilih akun kampusmu.` : 'Pakai email kampusmu, misalnya nama@students.unnes.ac.id.';
      else if (data.kampus && !tanpaDomain(data.kampus) && data.kampus !== kampus.kunci) gagal = `Email itu dari ${kampus.singkat}, tidak cocok dengan kampus yang dipilih.`;

      if (gagal) {
        aku.salah += 1;
        ws.serializeAttachment(aku);
        this.kirim(ws, { jenis: 'gagal', teks: gagal, ulang: Boolean(tiket.ulang || (tiket.email && !kampus)) });
        if (aku.salah >= 8) ws.close(1008, 'Terlalu banyak percobaan');
        return;
      }

      terverifikasi = true;
      // ingat = tanda pengenal untuk perangkat ini, supaya lain kali tidak perlu Google atau kode lagi.
      ingat = dipastikan ? await this.buatPengenal(email, gender) : null;
    }

    const blokir = this.blokirAktif(email);
    if (blokir) return this.kirim(ws, { jenis: 'gagal', teks: teksBlokir(blokir), tamu: modeTamu });

    // Menyambung lagi setelah koneksinya putus: teruskan obrolan yang tadi kalau temannya masih ada.
    const tadi = typeof data.sambung === 'string' ? this.ambilObrolan(email, data.sambung, aku.id) : null;
    ws.serializeAttachment({
      riwayat: this.riwayatDari(email), teman: null, terakhir: null, status: 'lobi', video: false, sinyal: 0, ...tadi,
      id: aku.id, email, kampus, terverifikasi, gender, mulai: 0, jumlah: 0, situs: aku.situs, lokal: aku.lokal, kontak: Date.now(), versi: data.versi === 2 ? 2 : 1,
    });
    this.kirim(ws, { jenis: 'masuk', aku: { kampus, terverifikasi, gender }, bisaVideo: this.bisaVideo(aku), ingat, ingatTamu, lanjut: Boolean(tadi) });
    this.umumkanJumlah();
  }

  // ---------- Memastikan email ----------

  // Mengembalikan { email } kalau terbukti, atau { gagal, ulang }. ulang = buang tanda pengenal yang tersimpan.
  async pastikan(data, cara) {
    if (typeof data.tiket === 'string' && data.tiket.startsWith('klop.')) return this.bacaPengenal(data.tiket);
    if (data.tiket && cara.google) return periksaTiket(data.tiket, cara.google);
    if (data.kodeEmail && cara.email) return this.cekKode(data);
    return { gagal: 'Pastikan dulu emailmu.', ulang: true };
  }

  // Isinya hanya email, masa berlaku, dan jenis kelamin, disimpan di browser orangnya sendiri. Server tidak menyimpan apa-apa.
  async buatPengenal(email, gender = null) {
    const isi = btoa(JSON.stringify([email, Date.now() + INGAT_HARI * 86400000, gender]));
    return `klop.${isi}.${await this.samar('pengenal', isi)}`;
  }

  async bacaPengenal(teks) {
    const ulangi = { gagal: 'Sudah lama tidak masuk. Pastikan emailmu sekali lagi.', ulang: true };
    const [, isi, tanda] = teks.split('.');
    if (!isi || !await kodeSama(tanda, await this.samar('pengenal', isi))) return ulangi;
    const [email, sampai, gender] = JSON.parse(atob(isi));
    return sampai > Date.now() ? { email, gender: genderSah(gender) } : ulangi;
  }

  // Pengenal sementara untuk tamu tanpa akun, supaya sambung ulang, laporan, dan blokir tetap berjalan.
  async buatPengenalTamu(id) {
    const isi = btoa(JSON.stringify([id]));
    return `tamu.${isi}.${await this.samar('pengenal-tamu', isi)}`;
  }

  async bacaPengenalTamu(teks) {
    if (typeof teks !== 'string' || !teks.startsWith('tamu.')) return null;
    const [, isi, tanda] = teks.split('.');
    if (!isi || !tanda || !await kodeSama(tanda, await this.samar('pengenal-tamu', isi))) return null;
    try {
      const [id] = JSON.parse(atob(isi));
      return adalahTamu(id) ? id : null;
    } catch { return null; }
  }

  // Mengembalikan '' kalau kode terkirim, atau penjelasan kalau gagal.
  async mintaKode(data, ip) {
    const cara = caraMasuk(this.env);
    if (!this.pakaiJatah(await this.samar('ip', ip), 30, 3600000)) return 'Terlalu banyak permintaan dari jaringan ini. Coba lagi sejam lagi, atau pakai Google.';
    if (cara.kode && (this.env.TEST_CODE === 'tanpa-kode' || data.kode !== this.env.TEST_CODE)) return 'Kode uji coba salah.';
    const email = rapikanEmail(data.email);
    if (email.length > 120 || !/^[a-z0-9._%-]+@/.test(email) || !kampusDariEmail(email)) return 'Pakai email kampusmu, misalnya nama@students.unnes.ac.id.';

    const siapa = await this.samar('email', email);
    this.sql('DELETE FROM kode_email WHERE dibuat < ?', Date.now() - KODE_MENIT * 60000);
    const lama = this.sql('SELECT dibuat FROM kode_email WHERE siapa = ?', siapa)[0];
    if (this.mengirim.has(siapa) || (lama && Date.now() - lama.dibuat < 60000)) return 'Kode baru saja dikirim. Tunggu semenit sebelum meminta lagi.';
    if (!this.pakaiJatah(siapa, 5, 86400000)) return 'Email ini sudah meminta 5 kode hari ini. Coba lagi besok, atau pakai Google.';

    this.mengirim.add(siapa);
    try {
      const kode = angkaAcak();
      const gagal = await kirimKode(this.env, email, kode);
      if (gagal) {
        this.sql('UPDATE jatah SET jumlah = jumlah - 1 WHERE siapa = ?', siapa);
        return gagal;
      }
      const tersamar = await this.samar('kode', email + kode);
      this.sql('INSERT OR REPLACE INTO kode_email VALUES (?, ?, ?, 0)', siapa, tersamar, Date.now());
      return '';
    } finally { this.mengirim.delete(siapa); }
  }

  async cekKode(data) {
    const email = rapikanEmail(data.email);
    const kampus = kampusDariEmail(email);
    // Diperiksa dulu, supaya kodenya tidak terbuang.
    if (kampus && data.kampus && !tanpaDomain(data.kampus) && data.kampus !== kampus.kunci) return { gagal: `Email itu dari ${kampus.singkat}, tidak cocok dengan kampus yang dipilih.` };
    const siapa = await this.samar('email', email);
    const tersamar = await this.samar('kode', email + String(data.kodeEmail).trim());
    // Percobaan dihitung lebih dulu, supaya tidak bisa menebak banyak kode sekaligus.
    const baris = this.sql('UPDATE kode_email SET salah = salah + 1 WHERE siapa = ? AND dibuat > ? AND salah < ? RETURNING kode, salah', siapa, Date.now() - KODE_MENIT * 60000, KODE_SALAH)[0];
    if (!baris) return { gagal: 'Kode sudah tidak berlaku. Minta kode baru.' };
    if (!await kodeSama(baris.kode, tersamar)) {
      const sisa = KODE_SALAH - baris.salah;
      return { gagal: sisa ? `Kode salah. Sisa ${sisa} percobaan.` : 'Kode salah. Minta kode baru.' };
    }
    // Satu kode hanya bisa dipakai sekali.
    if (!this.sql('DELETE FROM kode_email WHERE siapa = ? AND kode = ? RETURNING siapa', siapa, tersamar).length) return { gagal: 'Kode sudah dipakai. Minta kode baru.' };
    return { email };
  }

  // true kalau masih ada jatah: paling banyak "batas" kali dalam "rentang" milidetik.
  pakaiJatah(siapa, batas, rentang) {
    const sekarang = Date.now();
    this.sql('DELETE FROM jatah WHERE mulai < ? OR (siapa = ? AND mulai < ?)', sekarang - 86400000, siapa, sekarang - rentang);
    const { jumlah } = this.sql('INSERT INTO jatah VALUES (?, 1, ?) ON CONFLICT (siapa) DO UPDATE SET jumlah = jumlah + 1 RETURNING jumlah', siapa, sekarang)[0];
    return jumlah <= batas;
  }

  // Sidik jari yang hanya bisa dibuat server ini.
  async samar(untuk, teks) {
    this.kunci ??= crypto.subtle.importKey('raw', new TextEncoder().encode(this.sql('SELECT nilai FROM rahasia')[0].nilai), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const hasil = await crypto.subtle.sign('HMAC', await this.kunci, new TextEncoder().encode(untuk + ':' + teks));
    return [...new Uint8Array(hasil)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // ---------- Bukan bot ----------

  // Sekali per koneksi, sebelum pencarian pertama. Saat mencoba di laptop sendiri (localhost) dilewati.
  perluCekManusia(aku) { return !aku.manusia && !aku.lokal && adaTurnstile(this.env); }

  async manusia(ws, aku, token) {
    if (!this.perluCekManusia(aku) || aku.memeriksa) return;
    if (aku.gagalCek >= 5) return this.kirim(ws, { jenis: 'manusia', lolos: false });
    this.ubah(ws, { memeriksa: true });
    const lolos = await pastikanManusia(this.env, token, aku.situs);
    this.ubah(ws, { memeriksa: false, manusia: lolos, gagalCek: (aku.gagalCek ?? 0) + (lolos ? 0 : 1) });
    this.kirim(ws, { jenis: 'manusia', lolos });
  }

  // ---------- Ngobrol ----------

  // nomor = nomor pencarian dari browser. Browser mengulang nomor yang sama tiap 15 detik selama masih mencari,
  // jadi pengulangan yang terlambat datang tidak boleh memutus obrolan yang baru saja dimulai.
  async cari(ws, nomor) {
    const lama = ws.deserializeAttachment();
    if (nomor !== undefined && lama.nomor === nomor && lama.status === 'ngobrol') return;
    this.putuskan(ws);
    this.ubah(ws, { nomor, kontak: Date.now() });
    const aku = ws.deserializeAttachment();
    const baruPisah = Date.now() - (aku.pisah ?? 0) < JEDA_ULANG;

    // Semua yang sedang menunggu, selain diriku dan orang yang pernah terlibat laporan denganku.
    // Utamakan orang baru, bukan teman ngobrol yang terakhir. Berhenti begitu ketemu, supaya tetap cepat saat ramai.
    let teman;
    for (const lain of this.semua()) {
      const dia = lain.deserializeAttachment();
      if (lain === ws || dia.status !== 'cari' || dia.email === aku.email || !this.masihAda(lain, dia) || this.pernahLapor(aku.email, dia.email)) continue;
      if (dia.id !== aku.terakhir) { teman = lain; break; }
      if (!baruPisah) teman ??= lain;
    }

    if (!teman) {
      this.ubah(ws, { status: 'cari' });
      return;
    }
    const dia = teman.deserializeAttachment();
    const sesi = crypto.randomUUID(); // penanda obrolan ini
    const video = this.bisaVideo(aku) && this.bisaVideo(dia); // tanpa relay: teks saja
    // riwayat = 3 obrolan terakhir, supaya orang yang sudah kabur tetap bisa dilaporkan. Tidak pernah dikirim ke browser.
    const ingat = (orang, lawan) => [{ sesi, email: lawan.email }, ...orang.riwayat].slice(0, 3);
    this.ubah(ws, { status: 'ngobrol', teman: dia.id, terakhir: dia.id, sesi, video, sinyal: 0, ulang: 0, ulangPada: 0, riwayat: ingat(aku, dia) });
    this.ubah(teman, { status: 'ngobrol', teman: aku.id, terakhir: aku.id, sesi, video, sinyal: 0, ulang: 0, ulangPada: 0, riwayat: ingat(dia, aku) });
    this.kirim(ws, { jenis: 'ketemu', sesi, nomor: aku.nomor, teman: { kampus: dia.kampus, terverifikasi: Boolean(dia.terverifikasi), gender: dia.gender ?? null } });
    this.kirim(teman, { jenis: 'ketemu', sesi, nomor: dia.nomor, teman: { kampus: aku.kampus, terverifikasi: Boolean(aku.terverifikasi), gender: aku.gender ?? null } });
    if (video) await this.mulaiVideo(ws, teman, sesi);
  }

  berhenti(ws) { this.putuskan(ws); }

  pesan(ws, isi) {
    const teks = String(isi ?? '').trim().slice(0, 500);
    const aku = ws.deserializeAttachment();
    const teman = this.temanDari(aku);
    if (teks && !teman && this.temanDitahan(aku)) return this.kirim(ws, { jenis: 'info', teks: 'Belum terkirim. Temanmu sedang menyambung lagi.', kembali: teks });
    if (!teks || !teman) return;

    if (this.terlaluCepat(ws)) return this.kirim(ws, { jenis: 'info', teks: 'Pelan-pelan, pesan terakhir tidak terkirim.', kembali: teks });

    this.kirim(teman, { jenis: 'pesan', dariku: false, teks });
    this.kirim(ws, { jenis: 'pesan', dariku: true, teks });
  }

  // Ganti pertanyaan pembuka. Keduanya melihat gantinya.
  topik(ws, nomor) {
    const teman = this.temanDari(ws.deserializeAttachment());
    if (!teman || !Number.isInteger(nomor) || nomor < 1 || nomor > 999 || this.terlaluCepat(ws)) return;
    this.kirim(teman, { jenis: 'topik', nomor });
    this.kirim(ws, { jenis: 'topik', nomor });
  }

  // Paling banyak 10 pesan per 5 detik.
  terlaluCepat(ws) {
    const aku = ws.deserializeAttachment();
    const sekarang = Date.now();
    if (sekarang - aku.mulai > 5000) { aku.mulai = sekarang; aku.jumlah = 0; }
    aku.jumlah += 1;
    ws.serializeAttachment(aku);
    return aku.jumlah > 10;
  }

  // Bisa untuk obrolan yang sedang berjalan atau yang baru saja selesai. Satu obrolan, satu laporan.
  lapor(ws, alasan, sesi) {
    const aku = ws.deserializeAttachment();
    const obrolan = aku.riwayat.find((r) => r.sesi === sesi);
    if (!ALASAN.includes(alasan)) return;
    if (!obrolan) return this.kirim(ws, { jenis: 'info', teks: `Laporan tidak terkirim karena obrolannya sudah terlalu lama. Tulis ke ${KONTAK}.` });
    this.ubah(ws, { riwayat: aku.riwayat.filter((r) => r !== obrolan) });
    this.ctx.storage.sql.exec(
      'INSERT INTO laporan (waktu, pelapor, terlapor, alasan) VALUES (?, ?, ?, ?)',
      new Date().toISOString(), aku.email, obrolan.email, alasan,
    );
    if (aku.sesi === sesi) this.putuskan(ws);
    this.kirim(ws, { jenis: 'dilaporkan' });
    this.tinjauOtomatis(obrolan.email);
  }

  // ---------- Blokir ----------

  tinjauOtomatis(email) {
    if (this.blokirAktif(email)) return;
    // Laporan sebelum penangguhan terakhir tidak dihitung dua kali.
    const lama = this.sql('SELECT mulai FROM blokir WHERE email = ?', email)[0]?.mulai ?? '';
    const sejak = [lama, hariLagi(-RENTANG_HARI)].sort()[1];
    const { jumlah } = this.sql("SELECT COUNT(DISTINCT pelapor) AS jumlah FROM laporan WHERE terlapor = ? AND status = 'baru' AND waktu > ?", email, sejak)[0];
    if (jumlah >= BATAS_PELAPOR) this.blokir(email, TANGGUH_HARI, 'otomatis');
  }

  // Setelah laporan dibatalkan: cabut penangguhan otomatis kalau pelapor yang tersisa tidak cukup lagi.
  tinjauUlang(email) {
    const blokir = this.blokirAktif(email);
    if (blokir?.oleh !== 'otomatis') return;
    const sejak = new Date(Date.parse(blokir.mulai) - RENTANG_HARI * SEHARI).toISOString();
    const { jumlah } = this.sql("SELECT COUNT(DISTINCT pelapor) AS jumlah FROM laporan WHERE terlapor = ? AND status = 'baru' AND waktu > ?", email, sejak)[0];
    if (jumlah < BATAS_PELAPOR) this.sql('DELETE FROM blokir WHERE email = ?', email);
  }

  blokirAktif(email) {
    return this.sql('SELECT * FROM blokir WHERE email = ? AND (sampai IS NULL OR sampai > ?)', email, hariLagi(0))[0];
  }

  // hari = 0 berarti permanen. Orangnya langsung dikeluarkan kalau sedang online.
  blokir(email, hari, oleh) {
    this.sql('INSERT OR REPLACE INTO blokir (email, mulai, sampai, oleh) VALUES (?, ?, ?, ?)', email, hariLagi(0), hari ? hariLagi(hari) : null, oleh);
    const teks = teksBlokir(this.blokirAktif(email));
    for (const ws of this.semua().filter((orang) => orang.deserializeAttachment().email === email)) {
      this.putuskan(ws);
      this.kirim(ws, { jenis: 'gagal', teks, tamu: adalahTamu(email) });
      const { id, situs, lokal } = ws.deserializeAttachment();
      ws.serializeAttachment({ id, situs, lokal, status: 'tamu', salah: 0 });
      ws.close(1008, 'Diblokir');
    }
    this.umumkanJumlah();
  }

  // ---------- Halaman admin ----------

  async kelola(data, ip) {
    ip = await this.samar('ip', ip);
    // Paling banyak 8 kode salah per 15 menit dari satu alamat.
    const sekarang = Date.now();
    this.sql('DELETE FROM salah_kode WHERE mulai < ?', sekarang - 900000);
    if (this.sql('SELECT jumlah FROM salah_kode WHERE ip = ?', ip)[0]?.jumlah >= 8) return { status: 429, galat: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' };
    if (!await kodeSama(data.kode, this.env.ADMIN_CODE)) {
      this.sql('INSERT INTO salah_kode VALUES (?, 1, ?) ON CONFLICT (ip) DO UPDATE SET jumlah = jumlah + 1', ip, sekarang);
      return { status: 401, galat: 'Kode admin salah.' };
    }

    const email = rapikanEmail(data.email);
    const tandai = (status) => this.sql("UPDATE laporan SET status = ? WHERE terlapor = ? AND status = 'baru'", status, email);
    if (data.aksi !== 'lihat' && (email.length > 120 || !kampusDariIdentitas(email))) return { status: 400, galat: 'Itu bukan email kampus atau ID tamu.' };

    if (data.aksi === 'blokir') {
      if (![0, 1, 7, 30].includes(data.hari)) return { status: 400, galat: 'Lama blokir tidak dikenal.' };
      this.blokir(email, data.hari, 'admin');
      tandai('ditindak');
    }
    if (data.aksi === 'abaikan') {
      tandai('abaikan');
      this.sql("DELETE FROM blokir WHERE email = ? AND oleh = 'otomatis'", email);
    }
    if (data.aksi === 'buka') {
      tandai('abaikan');
      this.sql('DELETE FROM blokir WHERE email = ?', email);
    }
    // Batalkan semua laporan di antara dua orang, ke dua arah, supaya mereka bisa dipertemukan lagi.
    if (data.aksi === 'batal') {
      const pelapor = rapikanEmail(data.pelapor);
      const batal = this.sql("UPDATE laporan SET status = 'batal' WHERE status != 'batal' AND ((pelapor = ? AND terlapor = ?) OR (pelapor = ? AND terlapor = ?)) RETURNING id", pelapor, email, email, pelapor);
      if (!batal.length) return { status: 404, galat: 'Laporan itu tidak ada atau sudah dibatalkan.' };
      this.tinjauUlang(email);
      this.tinjauUlang(pelapor);
      // Kalau salah satunya sedang menunggu, carikan lagi. Yang ditunggu mungkin orang ini.
      const menunggu = this.semua().find((ws) => { const o = ws.deserializeAttachment(); return o.status === 'cari' && o.email === email; });
      if (menunggu) await this.cari(menunggu, menunggu.deserializeAttachment().nomor);
    }
    // Permintaan penghapusan data dari orangnya sendiri.
    if (data.aksi === 'hapus') {
      const siapa = await this.samar('email', email);
      this.sql('DELETE FROM laporan WHERE pelapor = ? OR terlapor = ?', email, email);
      this.riwayatLalu.delete(email);
      this.sql('DELETE FROM blokir WHERE email = ?', email);
      this.sql('DELETE FROM kode_email WHERE siapa = ?', siapa);
      this.sql('DELETE FROM jatah WHERE siapa = ?', siapa);
    }
    return this.ringkasan();
  }

  ringkasan() {
    const orang = new Map();
    for (const l of this.sql("SELECT waktu, pelapor, terlapor, alasan FROM laporan WHERE status = 'baru' ORDER BY id DESC LIMIT 1000")) {
      if (!orang.has(l.terlapor)) orang.set(l.terlapor, { email: l.terlapor, kampus: kampusDariIdentitas(l.terlapor), blokir: this.blokirAktif(l.terlapor) ?? null, laporan: [] });
      orang.get(l.terlapor).laporan.push({ waktu: l.waktu, pelapor: l.pelapor, alasan: l.alasan });
    }
    const pelapor = (o) => new Set(o.laporan.map((l) => l.pelapor)).size;
    const semua = this.semua().map((ws) => ws.deserializeAttachment().status);
    return {
      online: semua.length,
      ngobrol: semua.filter((s) => s === 'ngobrol').length,
      dilaporkan: [...orang.values()].map((o) => ({ ...o, pelapor: pelapor(o) })).sort((a, b) => b.pelapor - a.pelapor),
      ditinjau: this.sql("SELECT waktu, pelapor, terlapor, alasan, status FROM laporan WHERE status IN ('ditindak', 'abaikan') ORDER BY id DESC LIMIT 500")
        .map((l) => ({ ...l, kampus: kampusDariIdentitas(l.terlapor) })),
      diblokir: this.sql('SELECT * FROM blokir WHERE sampai IS NULL OR sampai > ? ORDER BY mulai DESC LIMIT 500', hariLagi(0))
        .map((b) => ({ ...b, kampus: kampusDariIdentitas(b.email) })),
    };
  }

  sql(perintah, ...isi) { return this.ctx.storage.sql.exec(perintah, ...isi).toArray(); }

  // ---------- Video ----------

  // Video langsung antar-browser memperlihatkan alamat IP ke lawan bicara.
  // Supaya tetap anonim, di internet video wajib lewat relay (TURN).
  // Tanpa kunci TURN, video hanya aktif saat dicoba di localhost.
  adaRelay() {
    return [this.env.TURN_KEY_ID, this.env.TURN_KEY_API_TOKEN].every((kunci) => kunci && kunci !== 'belum');
  }
  bisaVideo(aku) { return aku.lokal || this.adaRelay(); }

  // Dipanggil begitu dua orang dipasangkan. Keduanya sudah membuka kamera sebelum mencari.
  async mulaiVideo(ws, teman, sesi) {
    let ice = [];
    if (this.adaRelay()) {
      ice = await this.kunciRelay();
      // Selama menunggu kunci, salah satu mungkin sudah pergi atau pindah ke orang lain.
      if ([ws, teman].some((orang) => { const d = orang.deserializeAttachment(); return !d.teman || d.sesi !== sesi; })) return;
      if (!ice) {
        this.kirim(ws, { jenis: 'videoGagal' });
        this.kirim(teman, { jenis: 'videoGagal' });
        return;
      }
    }
    // putaran menandai sambungan yang ini, supaya sinyal dari sambungan sebelumnya diabaikan browser.
    const isi = { jenis: 'videoMulai', ice, relay: this.adaRelay(), putaran: crypto.randomUUID().slice(0, 8) };
    this.kirim(teman, { ...isi, pemanggil: false });
    this.kirim(ws, { ...isi, pemanggil: true });
  }

  // Videonya tidak muncul atau macet: bangun ulang sambungannya dari awal di kedua browser.
  async ulangVideo(ws, sesi) {
    const aku = ws.deserializeAttachment();
    const teman = this.temanDari(aku);
    const sekarang = Date.now();
    // Biasanya keduanya meminta bersamaan. Cukup dikerjakan sekali.
    if (!teman || !aku.video || aku.sesi !== sesi || sekarang - (aku.ulangPada ?? 0) < 5000 || (aku.ulang ?? 0) >= 20) return;
    for (const orang of [ws, teman]) this.ubah(orang, { ulangPada: sekarang, ulang: (aku.ulang ?? 0) + 1, sinyal: 0 });
    await this.mulaiVideo(ws, teman, sesi);
  }

  // Titipan data koneksi antar-browser. Diteruskan hanya ke pasangan yang sedang ngobrol.
  sinyal(ws, isi, sesi) {
    const aku = ws.deserializeAttachment();
    const teman = this.temanDari(aku);
    if (!teman || !aku.video || aku.sinyal >= 300 || (sesi && sesi !== aku.sesi)) return;
    this.ubah(ws, { sinyal: aku.sinyal + 1 });
    this.kirim(teman, { jenis: 'sinyal', isi });
  }

  async kunciRelay(lagi = true) {
    try {
      const jawab = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${this.env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: 14400 }),
      });
      if (!jawab.ok) throw new Error('TURN menjawab ' + jawab.status);
      // Port 53 diblokir browser dan hanya memperlambat, jadi dibuang (saran dari dokumentasi Cloudflare).
      const { iceServers } = await jawab.json();
      return [iceServers].flat().map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => !/:53(\?|$)/.test(u)) })).filter((s) => s.urls.length);
    } catch (galat) {
      console.error('Gagal mengambil kunci relay:', galat.message);
      if (lagi) return this.kunciRelay(false);
      return null;
    }
  }

  // 1000, 1001 dan 1005 berarti orangnya memang keluar atau menutup halaman. Selain itu koneksinya yang putus.
  pergi(ws, kode) {
    const aku = ws.deserializeAttachment();
    if (aku.status !== 'tamu') this.simpanRiwayat(aku);
    if (aku.status === 'ngobrol' && aku.versi === 2 && ![1000, 1001, 1005].includes(kode)) this.tahan(ws, aku);
    else this.putuskan(ws);
    this.umumkanJumlah();
  }

  // ---------- Menyambung lagi ----------

  // Obrolan terakhir orang ini dari koneksi sebelumnya, paling lama 10 menit yang lalu.
  riwayatDari(email) {
    // Koneksi yang lama kadang belum sempat ditutup saat yang baru datang.
    const lama = this.semua().map((ws) => ws.deserializeAttachment()).find((d) => d.email === email && d.riwayat.length);
    const lalu = this.riwayatLalu.get(email);
    return lama?.riwayat ?? (lalu && Date.now() - lalu.pada < SIMPAN_RIWAYAT ? lalu.riwayat : []);
  }

  simpanRiwayat({ email, riwayat }) {
    for (const [siapa, { pada }] of this.riwayatLalu) if (Date.now() - pada > SIMPAN_RIWAYAT) this.riwayatLalu.delete(siapa);
    if (email && riwayat) this.riwayatLalu.set(email, { riwayat, pada: Date.now() });
  }

  tahan(ws, aku) {
    ws.serializeAttachment({ id: aku.id, status: 'tamu', salah: 0 });
    const kunci = `${aku.sesi}|${aku.email}`;
    this.ditahan.set(kunci, { aku, timer: setTimeout(() => this.lepasTahanan(kunci), TAHAN) });
    const teman = this.temanDari(aku);
    if (teman) this.kirim(teman, { jenis: 'temanPutus', sesi: aku.sesi });
  }

  // Tidak kembali juga: baru sekarang obrolannya berakhir.
  lepasTahanan(kunci) {
    const orang = this.ditahan.get(kunci);
    if (!orang) return;
    this.ditahan.delete(kunci);
    clearTimeout(orang.timer);
    const teman = this.temanDari(orang.aku);
    if (!teman || teman.deserializeAttachment().sesi !== orang.aku.sesi) return;
    this.ubah(teman, { status: 'lobi', teman: null, video: false, pisah: Date.now() });
    this.kirim(teman, { jenis: 'temanPergi', sesi: orang.aku.sesi });
  }

  temanDitahan(aku) { return aku.status === 'ngobrol' ? [...this.ditahan.values()].find((o) => o.aku.sesi === aku.sesi && o.aku.email !== aku.email) : undefined; }

  // Mengembalikan data obrolan yang tadi, atau null kalau sudah berakhir.
  ambilObrolan(email, sesi, idBaru) {
    const kunci = `${sesi}|${email}`;
    let aku = this.ditahan.get(kunci)?.aku;
    if (aku) {
      clearTimeout(this.ditahan.get(kunci).timer);
      this.ditahan.delete(kunci);
    } else {
      // Browser sering lebih dulu sadar koneksinya putus daripada server. Koneksi yang lama digantikan.
      const lama = this.semua().find((ws) => { const d = ws.deserializeAttachment(); return d.status === 'ngobrol' && d.email === email && d.sesi === sesi; });
      if (!lama) return null;
      aku = lama.deserializeAttachment();
      lama.serializeAttachment({ id: aku.id, status: 'tamu', salah: 0 });
      lama.close(4001, 'Digantikan');
    }
    const teman = this.temanDari(aku);
    const ditahan = this.temanDitahan(aku); // keduanya putus bersamaan
    if (ditahan) Object.assign(ditahan.aku, { teman: idBaru, terakhir: idBaru });
    else if (!teman) return null;
    if (teman) {
      this.ubah(teman, { teman: idBaru, terakhir: idBaru });
      this.kirim(teman, { jenis: 'temanKembali', sesi });
    }
    return aku;
  }

  // Koneksi ponsel yang mati mendadak bisa tampak hidup lama sekali di server. Yang tidak terdengar lagi jangan dipasangkan.
  masihAda(ws, orang) {
    const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
    return Date.now() - Math.max(ping, orang.kontak ?? 0) < DIAM;
  }

  // ---------- Pembantu ----------

  // Akhiri obrolan atau pencarian. Teman ngobrol diberi tahu.
  putuskan(ws) {
    const aku = ws.deserializeAttachment();
    if (aku.status === 'tamu') return;
    const teman = this.temanDari(aku);
    const ditahan = this.temanDitahan(aku);
    const pisah = aku.status === 'ngobrol' ? Date.now() : aku.pisah;
    this.ubah(ws, { status: 'lobi', teman: null, video: false, pisah });
    if (ditahan) { // sedang menyambung lagi, tapi sudah tidak ditunggu
      clearTimeout(ditahan.timer);
      this.ditahan.delete(`${ditahan.aku.sesi}|${ditahan.aku.email}`);
    }
    if (teman) {
      this.ubah(teman, { status: 'lobi', teman: null, video: false, pisah });
      this.kirim(teman, { jenis: 'temanPergi', sesi: aku.sesi });
    }
  }

  temanDari(aku) { return aku.teman ? this.ctx.getWebSockets(aku.teman).find((ws) => ws.readyState === WebSocket.OPEN) : undefined; }

  semua() {
    return this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.OPEN && ws.deserializeAttachment().status !== 'tamu');
  }

  pernahLapor(a, b) {
    return this.ctx.storage.sql.exec(
      "SELECT 1 FROM laporan WHERE status != 'batal' AND ((pelapor = ? AND terlapor = ?) OR (pelapor = ? AND terlapor = ?)) LIMIT 1", a, b, b, a,
    ).toArray().length > 0;
  }

  // Paling sering sekali tiap 5 detik. Tanpa jeda ini, 1000 orang yang datang bersamaan berarti sejuta kiriman.
  umumkanJumlah() {
    this.menungguUmum ??= setTimeout(() => {
      this.menungguUmum = null;
      const orang = this.semua();
      for (const ws of orang) this.kirim(ws, { jenis: 'online', jumlah: orang.length });
    }, 5000);
  }

  ubah(ws, perubahan) { ws.serializeAttachment({ ...ws.deserializeAttachment(), ...perubahan }); }

  kirim(ws, data) { try { ws.send(JSON.stringify(data)); } catch { /* koneksi sudah tertutup */ } }
}

// ---------- Pembantu ----------

// nama+apa@kampus.ac.id sama dengan nama@kampus.ac.id, supaya blokir tidak mudah diakali.
function rapikanEmail(email) { return String(email ?? '').trim().toLowerCase().replace(/\+[^@]*(?=@)/, ''); }
const adalahTamu = (id) => /^tamu:[a-f0-9]{12}$/.test(String(id ?? ''));
const kampusDariIdentitas = (id) => (adalahTamu(id) ? KAMPUS_TAMU : kampusDariEmail(id));
const genderSah = (g) => (g === 'L' || g === 'P' ? g : null);

// 6 angka acak, semua kemungkinan sama besar
function angkaAcak() {
  const wadah = new Uint32Array(1);
  do crypto.getRandomValues(wadah); while (wadah[0] >= 4294000000);
  return String(wadah[0] % 1000000).padStart(6, '0');
}

// Waktu sekian hari dari sekarang, dalam bentuk teks yang bisa diurutkan.
function hariLagi(hari) { return new Date(Date.now() + hari * 86400000).toISOString(); }

function teksBlokir({ sampai }) {
  const banding = ` Merasa keliru? Tulis ke ${KONTAK}.`;
  if (!sampai) return 'Akunmu diblokir karena melanggar aturan Klop.' + banding;
  const kapan = new Date(sampai).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'long', timeStyle: 'short' });
  return `Akunmu ditangguhkan sampai ${kapan} WIB karena dilaporkan pengguna lain.${banding}`;
}

// Dibandingkan lewat sidik jarinya, supaya lamanya proses tidak membocorkan kode.
async function kodeSama(a, b) {
  const sidik = (teks) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(teks ?? '')));
  return crypto.subtle.timingSafeEqual(await sidik(a), await sidik(b));
}
