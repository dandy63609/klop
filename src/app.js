// TAMPILAN (berjalan di browser)
import { BUKAN_GOOGLE, daftarKampus, kampusDariEmail, pasangLengkap, tanpaDomain } from '../shared/kampus.js';
import { balikKartu, gerak, gulir, HALUS, naik } from './gerak.js';
import { buatLencanaVerifikasi, buatLogo } from './logo.js';
import { Pemeriksa } from './periksa.js';
import { pilihKampus } from './pilih-kampus.js';
import { pertanyaanKe } from './pertanyaan.js';
import { DALAM_APLIKASI, PONSEL, tingkatAwal, Video } from './video.js';

const $ = (id) => document.getElementById(id);
const GENDER_TEKS = { L: 'Laki-laki', P: 'Perempuan' };
let ws;
let kampusAku;
let kampusTeman;
let terverifikasiAku = false;
let terverifikasiTeman = false;
let genderAku = null;
let genderTeman = null;
let langsungCari = false; // setelah menekan Mulai dari layar awal, langsung mulai mencari begitu masuk & kamera siap
let tiketTamu = bacaIngatanTamu();
let bisaVideo = false;
let kameraNyala = true; // false kalau dimatikan lewat tombol kamera
let statusKamera = 'belum'; // 'belum' diminta, 'menunggu' izin, 'nyala', 'gagal' atau 'mati'
let galatKamera = '';
let kameraTemanMati = false;
let sesi; // penanda obrolan terakhir, dipakai saat melapor
let nomorTopik = 0;
let lamaCari; // timer sebelum menawarkan mengajak teman
let jeda; // timer sebelum mencari lagi secara otomatis
let nomorCari = Math.floor(Math.random() * 1e6); // pencarian yang keberapa, supaya hasil pencarian lama diabaikan

// ---------- Keadaan layar ----------
// 'tamu'    : belum masuk
// 'masuk'   : sedang masuk dengan akun yang diingat
// 'kamera'  : kamera belum siap
// 'siap'    : belum mencari
// 'cek'     : Cloudflare memastikan ini bukan bot
// 'cari'    : sedang mencari
// 'ngobrol' : sudah dipasangkan

let keadaan = 'tamu';

function ubahKeadaan(baru, judul, catatan = '') {
  if ($('judul').textContent !== judul) naik($('judul').parentElement);
  // Cahaya mengelilingi tombol: terus selama mencari, dan dua putaran saat siap ditekan.
  if (baru !== keadaan) { $('tombol-lanjut').dataset.cahaya = ''; void $('tombol-lanjut').offsetWidth; } // mulai lagi dari awal
  $('tombol-lanjut').dataset.cahaya = baru === 'cari' || baru === 'cek' ? 'terus' : baru === 'tamu' || baru === 'siap' ? 'sebentar' : '';
  keadaan = baru;
  $('layar-utama').dataset.keadaan = baru; // di ponsel, bagian atas halaman disembunyikan selama mencari dan ngobrol
  if (baru !== 'cek') tutupCek();
  $('judul').textContent = judul;
  $('catatan').textContent = catatan;
  const ngobrol = baru === 'ngobrol';
  if (!ngobrol && $('dialog-pergi').open) $('dialog-pergi').close('');
  jagaLayar();
  aturKameraku();
  aturKeluar();
  $('tulisan-lanjut').textContent = { tamu: 'Mulai', masuk: 'Sebentar', kamera: 'Nyalakan kamera', siap: 'Mulai', cek: 'Memeriksa', cari: 'Mencari', ngobrol: 'Lanjut' }[baru];
  $('tombol-lanjut').disabled = ['cari', 'cek', 'masuk'].includes(baru);
  $('tombol-berhenti').hidden = !(ngobrol || baru === 'cari' || baru === 'cek');
  aturLapor();
  aturPencarian(baru === 'cari');
  for (const tombol of [$('buka-reaksi'), ...$('reaksi').children]) tombol.disabled = !ngobrol;
  bukaReaksi(false);
  $('teks').disabled = !ngobrol;
  $('form-pesan').querySelector('button').disabled = !ngobrol;
  $('label-teman').hidden = !ngobrol;
  if (!ngobrol) {
    $('layar-teman').classList.remove('tersambung', 'tanpa-kamera');
    kameraTemanMati = temanPindah = false;
    berhentiPulih();
  }
}

// Orang yang sudah pergi tetap bisa dilaporkan, sampai bertemu orang baru.
function aturLapor() {
  $('tombol-lapor').hidden = !sesi || keadaan === 'kamera';
  const nama = keadaan === 'ngobrol' ? 'Laporkan' : 'Laporkan yang tadi';
  $('tombol-lapor').title = nama;
  $('tombol-lapor').ariaLabel = nama;
}

// Kembali ke layar awal. Kameranya tetap menyala, hanya untuk dilihat sendiri.
function keTamu(judul = 'Ketemu mahasiswa dari kampus lain', catatan = 'Langsung tekan Mulai untuk ngobrol sebagai tamu (18+), atau verifikasi email kampus untuk dapat lencana terverifikasi.') {
  batalJeda();
  berhentiSambung();
  langsungCari = false;
  terverifikasiAku = false;
  terverifikasiTeman = false;
  genderAku = null;
  genderTeman = null;
  sesi = null;
  video.putus();
  if ($('dialog-lapor').open) $('dialog-lapor').close('');
  kosongkanChat();
  gulir($('online'), '');
  ubahKeadaan('tamu', judul, catatan);
}
const sudahMasuk = () => keadaan !== 'tamu' && keadaan !== 'masuk';

// textContent dipakai supaya tulisan orang lain tidak pernah dianggap HTML.
function elemen(tag, kelas, teks) {
  const el = document.createElement(tag);
  el.className = kelas;
  el.textContent = teks;
  return el;
}

function isiLabel(id, kampus, terverifikasi = false, gender = null) {
  const isi = [buatLogo(kampus), elemen('strong', '', kampus.singkat)];
  if (terverifikasi) isi.push(buatLencanaVerifikasi());
  if (gender && GENDER_TEKS[gender]) isi.push(elemen('span', 'tag-gender', GENDER_TEKS[gender]));
  isi.push(elemen('span', 'nama-lengkap', kampus.lengkap));
  $(id).replaceChildren(...isi);
}

// Pesan orang ditemani logo kampusnya. Pesan sistem boleh berlogo juga.
function tambahPesan(dariku, teks) {
  const baris = elemen('div', dariku ? 'baris dariku' : 'baris', '');
  const hanyaEmoji = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]{1,12}$/u.test(teks);
  baris.append(buatLogo(dariku ? kampusAku : kampusTeman), elemen('div', hanyaEmoji ? 'gelembung emoji' : 'gelembung', teks));
  const diBawah = $('pesan').scrollHeight - $('pesan').scrollTop - $('pesan').clientHeight < 60;
  tambah(baris, dariku || diBawah);
  if (dariku) belumDibaca = 0; // sudah membalas, berarti sudah melihat
  kabari(`${dariku ? 'Kamu' : kampusTeman.singkat}: ${teks}`, !dariku && (chatTerlipat || !diBawah));
  if (!dariku && document.hidden) document.title = `(${++belumDilihat}) Pesan baru di Klop`;
}

function tambahSistem(teks, kampus, terverifikasi = false) {
  const baris = elemen('div', 'sistem', '');
  if (kampus) baris.append(buatLogo(kampus));
  baris.append(elemen('span', '', teks));
  if (terverifikasi) baris.append(buatLencanaVerifikasi('Terverifikasi'));
  tambah(baris);
}

function tambah(baris, keBawah = true) {
  $('pesan').append(baris);
  while ($('pesan').children.length > 200) $('pesan').firstChild.remove();
  if (keBawah) $('pesan').scrollTop = $('pesan').scrollHeight;
  if (chatTerlipat) return;
  const emoji = baris.querySelector('.emoji');
  if (emoji) gerak(emoji, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], 240, 'cubic-bezier(.2, .9, .3, 1.2)');
  else naik(baris, 8, 180);
}

function kosongkanChat() {
  $('pesan').replaceChildren();
  $('teks').value = ''; // tulisan untuk orang ini jangan terkirim ke orang berikutnya
  $('isi-kabar').textContent = '';
  sudahDibaca();
}

// ---------- Tinggi chat dan kabar pesan baru ----------
let chatTerlipat = false;
let tinggiChat = null; // null = ukuran bawaan
let belumDibaca = 0; // datang saat chat dilipat atau sedang digulir ke atas
let belumDilihat = 0; // datang saat pengguna membuka tab lain

function kabari(teks, baru) {
  $('isi-kabar').textContent = teks;
  if (baru) belumDibaca++;
  gambarKabar();
}

function sudahDibaca() {
  belumDibaca = 0;
  gambarKabar();
}

function gambarKabar() {
  $('kepala-chat').classList.toggle('baru', belumDibaca > 0);
  $('kabar').hidden = !chatTerlipat && !belumDibaca;
  $('jumlah-baru').hidden = !belumDibaca;
  gulir($('jumlah-baru'), belumDibaca > 99 ? '99+' : belumDibaca || '');
  $('teks').placeholder = chatTerlipat && belumDibaca ? $('isi-kabar').textContent : 'Tulis pesan'; // dilipat: isi pesannya tetap terbaca
  $('atur-chat').ariaExpanded = String(!chatTerlipat);
  $('atur-chat').ariaLabel = chatTerlipat ? 'Buka chat' : belumDibaca ? 'Lihat pesan terbaru' : 'Lipat chat';
}

function aturChat(tinggi, terlipat) {
  chatTerlipat = terlipat;
  tinggiChat = tinggi;
  $('chat').classList.toggle('terlipat', terlipat);
  $('chat').classList.toggle('diatur', tinggi !== null);
  if (tinggi !== null) $('chat').style.setProperty('--tinggi-chat', `${Math.round(tinggi)}px`);
  if (terlipat) gambarKabar();
  else sudahDibaca();
}

// Lipat atau buka dengan gerakan. Video hanya diatur ulang sekali: sebelum chat terbuka, atau setelah chat tertutup.
let geser = null;
function lipatChat(terlipat) {
  // Diketuk lagi saat masih bergerak: batalkan yang lama, supaya tidak menimpa pilihan terakhir.
  geser = null;
  for (const el of [$('chat'), $('kepala-chat')]) el.getAnimations().forEach((a) => a.cancel());
  if (!terlipat) aturChat(tinggiChat, false);
  const tinggi = $('pesan').offsetHeight;
  const sudut = getComputedStyle($('chat')).borderRadius;
  const buka = [{ clipPath: `inset(${tinggi}px 0 0 round ${sudut})` }, { clipPath: `inset(0 0 0 round ${sudut})` }];
  const kepala = [{ transform: `translateY(${tinggi}px)` }, { transform: 'none' }];
  const lama = terlipat ? 200 : 260;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (terlipat) aturChat(tinggiChat, true);
    return;
  }
  const main = gerak($('chat'), terlipat ? buka.reverse() : buka, lama);
  gerak($('kepala-chat'), terlipat ? kepala.reverse() : kepala, lama);
  if (!terlipat) return;
  if (!main) return aturChat(tinggiChat, true);
  geser = main;
  main.onfinish = () => { geser = null; aturChat(tinggiChat, true); };
}

// Pilihan chat diingat terpisah untuk ponsel miring. Di sana bawaannya dilipat, supaya videonya besar.
const miring = matchMedia('(orientation: landscape) and (max-height: 520px) and (min-width: 560px)');
function simpanChat(terlipat = chatTerlipat) {
  try { localStorage.setItem(miring.matches ? 'klop-chat-miring' : 'klop-chat', JSON.stringify([tinggiChat, terlipat])); } catch {}
}
function muatChat() {
  let pilihan = null;
  try { pilihan = JSON.parse(localStorage.getItem(miring.matches ? 'klop-chat-miring' : 'klop-chat')); } catch {}
  const [tinggi, terlipat] = pilihan ?? [null, miring.matches];
  aturChat(tinggi > 0 ? tinggi : null, terlipat === true);
}
muatChat();
miring.addEventListener('change', muatChat);

let seret = null;
let habisDiseret = false;
$('atur-chat').addEventListener('pointerdown', (e) => {
  if (e.button) return;
  if (geser) { habisDiseret = false; return; } // sedang menutup: ketukannya diurus oleh 'click'
  habisDiseret = false;
  seret = { y: e.clientY, awal: $('pesan').offsetHeight, sebelumnya: tinggiChat, bergerak: false };
  $('atur-chat').setPointerCapture(e.pointerId);
});
$('atur-chat').addEventListener('mousedown', (e) => e.preventDefault()); // teks yang terseleksi jangan ikut terseret
$('atur-chat').addEventListener('pointermove', (e) => {
  if (!seret) return;
  const naik = seret.y - e.clientY;
  if (!seret.bergerak && Math.abs(naik) < 6) return;
  seret.bergerak = true;
  $('kepala-chat').classList.add('diseret');
  aturChat(Math.max(1, seret.awal + naik), false);
});
function lepas() {
  $('kepala-chat').classList.remove('diseret');
  if (seret?.bergerak) {
    habisDiseret = true;
    const tinggi = $('pesan').offsetHeight; // sudah dibatasi oleh CSS
    // Diseret sampai hampir habis berarti ingin dilipat. Ukuran sebelumnya dipakai lagi saat dibuka.
    if (tinggi < 50) aturChat(seret.sebelumnya, true);
    else aturChat(tinggi, false);
    simpanChat();
  }
  seret = null;
}
$('atur-chat').addEventListener('pointerup', lepas);
$('atur-chat').addEventListener('pointercancel', lepas);
$('atur-chat').addEventListener('click', () => {
  if (habisDiseret) { habisDiseret = false; return; }
  if (!chatTerlipat && belumDibaca) {
    $('pesan').scrollTop = $('pesan').scrollHeight;
    sudahDibaca();
    return;
  }
  const terlipat = !(chatTerlipat || geser); // sedang menutup dianggap sudah tertutup
  lipatChat(terlipat);
  simpanChat(terlipat);
});
$('atur-chat').addEventListener('keydown', (e) => {
  habisDiseret = false;
  const arah = { ArrowUp: 40, ArrowDown: -40 }[e.key];
  if (!arah || chatTerlipat) return;
  e.preventDefault();
  aturChat(Math.max(60, $('pesan').offsetHeight + arah), false);
  aturChat($('pesan').offsetHeight, false);
  simpanChat();
});
$('pesan').addEventListener('scroll', () => {
  if (belumDibaca && !chatTerlipat && $('pesan').scrollHeight - $('pesan').scrollTop - $('pesan').clientHeight < 20) sudahDibaca();
});
const JUDUL_HALAMAN = document.title;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  belumDilihat = 0;
  document.title = JUDUL_HALAMAN;
});

// Pertanyaan pembuka di ruang chat, sama untuk keduanya. Kalau diganti, pindah ke paling bawah.
function tampilkanTopik(nomor) {
  nomorTopik = nomor;
  document.getElementById('topik')?.remove();
  const kartu = elemen('div', '', '');
  kartu.id = 'topik';
  const ganti = elemen('button', '', 'Ganti');
  ganti.ariaLabel = 'Ganti pertanyaan';
  ganti.addEventListener('click', () => kirim({ jenis: 'topik', nomor: nomorTopik + 1 }));
  kartu.append(elemen('strong', '', pertanyaanKe(sesi, nomor)), ganti);
  tambah(kartu);
}

function siap(judul = 'Siap?', catatan) {
  const keterangan = catatan ?? (terverifikasiAku
    ? 'Tekan Mulai. Begitu dipasangkan, kalian langsung saling melihat.'
    : 'Tekan Mulai untuk ngobrol sebagai tamu, atau tekan Verifikasi di atas untuk dapat lencana kampus.');
  ubahKeadaan('siap', judul, bisaVideo ? keterangan : 'Video belum aktif di sini, jadi kalian ngobrol lewat chat di bawah.');
}

// Papan ketik iPhone menutupi halaman dan mendorongnya ke atas, sehingga video teman hilang dari layar.
// Jadi tinggi halaman disesuaikan sendiri. Di Android ini sudah diurus browser, dan selisihnya selalu nol.
function aturPapanKetik() {
  const { height, scale, offsetTop } = visualViewport;
  const tertutup = innerHeight - height * scale > 120;
  document.documentElement.classList.toggle('ketik', tertutup);
  if (!tertutup) return;
  document.documentElement.style.setProperty('--tinggi-layar', `${Math.round(height * scale)}px`);
  document.documentElement.style.setProperty('--geser-layar', `${Math.max(0, Math.round(offsetTop))}px`);
  if (!document.querySelector('dialog[open]')) scrollTo(0, 0);
}
// Android mengecilkan halamannya saat papan ketik terbuka. Bedakan dari layar yang memang pendek: bandingkan dengan tinggi penuhnya.
const tinggiPenuh = {};
function cekMengetik() {
  tinggiPenuh[innerWidth] = Math.max(tinggiPenuh[innerWidth] ?? 0, innerHeight);
  const terbuka = innerHeight < tinggiPenuh[innerWidth] - 120;
  document.documentElement.classList.toggle('mengetik', terbuka && document.activeElement === $('teks'));
  // Daftar kampus muncul di bawah kotaknya, jadi geser kotaknya ke atas supaya daftarnya tidak tertutup papan ketik.
  if (document.activeElement !== $('kampus') || !(terbuka || document.documentElement.classList.contains('ketik'))) return;
  const jendela = $('layar-masuk').querySelector('.kartu-masuk');
  if (jendela) jendela.scrollTop += $('kampus').getBoundingClientRect().top - jendela.getBoundingClientRect().top - (terbuka && innerHeight >= 400 ? 104 : visualViewport?.height < 200 ? 8 : 40);
}
cekMengetik();
for (const kejadian of ['resize', 'focusin', 'focusout']) addEventListener(kejadian, () => requestAnimationFrame(cekMengetik));
if (window.visualViewport) visualViewport.addEventListener('resize', () => requestAnimationFrame(cekMengetik));
if (window.visualViewport) for (const kejadian of ['resize', 'scroll']) visualViewport.addEventListener(kejadian, aturPapanKetik);
document.addEventListener('touchstart', () => {}, { passive: true }); // tanpa ini, Safari tidak menampilkan efek tombol ditekan

// Saat papan ketik ponsel muncul, ruang chat menyusut. Tetap tampilkan pesan terbaru.
new ResizeObserver(() => { $('pesan').scrollTop = $('pesan').scrollHeight; }).observe($('pesan'));

// ---------- Kamera ----------

const periksa = new Pemeriksa({
  layar: $('video-teman'),
  berubah(hasil) { statusPeriksa = hasil; aturLayarTeman(); },
  terdeteksi() {
    video.putus();
    kirim({ jenis: 'berhenti' });
    kosongkanChat();
    siap('Obrolan dihentikan', 'Videonya terdeteksi mengandung konten seksual. Tekan bendera merah untuk melaporkannya.');
  },
});
let statusPeriksa = 'periksa';

// Buramkan video teman selama belum lolos pemeriksaan, dan jelaskan alasannya.
function aturLayarTeman(baruTersambung = false) {
  const kelas = $('layar-teman').classList;
  const terlihat = kelas.contains('tersambung') && !kelas.contains('buram') && !kelas.contains('tanpa-kamera');
  const akanTerlihat = (baruTersambung || kelas.contains('tersambung')) && statusPeriksa === 'aman' && !kameraTemanMati;
  if (keadaan === 'ngobrol' && !terlihat && akanTerlihat) balikKartu($('judul').closest('.tengah'));
  if (baruTersambung) kelas.add('tersambung');
  $('layar-teman').classList.toggle('buram', statusPeriksa !== 'aman');
  $('layar-teman').classList.toggle('tanpa-kamera', kameraTemanMati);
  if (keadaan !== 'ngobrol' || !$('layar-teman').classList.contains('tersambung')) return;
  $('judul').textContent = temanPindah ? 'Temanmu sedang membuka aplikasi lain' : kameraTemanMati ? 'Kameranya dimatikan' : statusPeriksa === 'gagal' ? 'Video diburamkan' : 'Memeriksa video';
  $('catatan').textContent = !kameraTemanMati && statusPeriksa === 'gagal' ? 'Pemeriksa keamanan gagal dimuat. Kalian masih bisa chat, atau muat ulang halaman ini.' : !kameraTemanMati && statusPeriksa === 'periksa' ? 'Hanya lama saat pertama kali.' : '';
}

const video = new Video({
  periksa,
  layarAku: $('video-aku'),
  layarTeman: $('video-teman'),
  kirimSinyal: (isi) => kirim({ jenis: 'sinyal', isi, sesi }),
  tersambung() { clearTimeout(timerPulih); aturLayarTeman(true); },
  mengalir() { kaliPulih = 0; },
  // Tersambung tapi gambarnya beku: coba dua kali saja, karena suaranya mungkin masih jalan.
  macet(beku) { if (!beku || kaliPulih < 2) pulihkanVideo(); },
  berat: hemat,
  kameraHilang: () => pulihkanKameraku(),
  suara(boleh) {
    if (boleh === !perluDisentuh) return;
    perluDisentuh = !boleh;
    if (!boleh) tambahSistem('Ketuk layar di mana saja untuk menyalakan suara temanmu.');
  },
});
// Sebagian browser baru mau memutar suara setelah layarnya disentuh.
let perluDisentuh = false;
document.addEventListener('click', () => { if (perluDisentuh) video.putar(); });

// Perangkat ini keteteran: matikan juga efek kaca, karena blur berat untuk digambar. Ponsel sudah tanpa blur sejak awal.
function hemat() { document.documentElement.classList.add('hemat'); }
if (tingkatAwal() === 2) hemat();

// ---------- Memulihkan video ----------
// Gambarnya tidak datang, atau macet di tengah jalan: bangun ulang sambungannya, paling banyak 4 kali berturut-turut.
let kaliPulih = 0;
let timerPulih;
let temanTerputus = false; // temanku sedang menyambung lagi
let temanPindah = false; // temanku sedang membuka aplikasi lain di ponselnya

function berhentiPulih() {
  clearTimeout(timerPulih);
  kaliPulih = 0;
  temanTerputus = false;
}

function pulihkanVideo() {
  clearTimeout(timerPulih);
  if (keadaan !== 'ngobrol' || !bisaVideo) return;
  if (ws?.readyState !== WebSocket.OPEN || temanTerputus) return; // dilanjutkan begitu keduanya tersambung lagi
  if (++kaliPulih > 4) return videoGagal();
  video.putus();
  $('layar-teman').classList.remove('tersambung');
  $('judul').textContent = 'Menyambungkan ulang video';
  $('catatan').textContent = 'Kalian masih bisa chat.';
  kirim({ jenis: 'mintaVideo', sesi });
  timerPulih = setTimeout(pulihkanVideo, 8000); // kalau servernya tidak menjawab
}

// Kamera sendiri terhenti: buka lagi tanpa memutus obrolan. Kalau layarnya sedang mati, tunggu sampai dibuka.
let terakhirPulih = 0;
async function pulihkanKameraku(dipaksa = false) {
  if (document.hidden || (statusKamera !== 'nyala' && !dipaksa)) return;
  if (!dipaksa && Date.now() - terakhirPulih < 5000) return;
  terakhirPulih = Date.now();
  if (dipaksa) aturKameraku('menunggu');
  const galat = await video.pulihkanMedia();
  terakhirPulih = Date.now();
  if (statusKamera === 'mati' || statusKamera === 'belum') return; // keburu dimatikan
  aturKameraku(galat ? 'gagal' : 'nyala', galat);
  if (keadaan !== 'ngobrol') return;
  kabariKamera();
  if (!galat && !video.pc) pulihkanVideo();
}

// Beri tahu teman apakah kameraku bisa dilihat.
function kabariKamera() {
  const pindah = PONSEL && document.hidden;
  kirim({ jenis: 'sinyal', sesi, isi: { kamera: kameraNyala && statusKamera === 'nyala' && !pindah, pindah } });
}

document.addEventListener('visibilitychange', () => {
  if (PONSEL && keadaan === 'ngobrol') kabariKamera();
  if (document.hidden) return;
  jagaLayar();
  cekKoneksi();
  video.putarAku();
  if (keadaan === 'ngobrol') video.putar();
  // iPhone biasanya menyalakan kameranya sendiri setelah sebentar. Kalau tidak, buka ulang.
  setTimeout(() => { if (statusKamera === 'nyala' && !video.sehat()) pulihkanKameraku(); }, 1500);
});

// Layar ponsel yang mati sendiri menghentikan kamera dan memutus koneksi. Tahan selama mencari dan ngobrol.
let kunciLayar = null;
let memintaKunci = false;
async function jagaLayar() {
  const perlu = (keadaan === 'ngobrol' || keadaan === 'cari') && !document.hidden;
  if (!perlu) { kunciLayar?.release().catch(() => {}); kunciLayar = null; return; }
  if (!navigator.wakeLock || (kunciLayar && !kunciLayar.released)) return;
  if (memintaKunci) return; // dua permintaan sekaligus membuat salah satunya tidak pernah dilepas
  memintaKunci = true;
  kunciLayar = await navigator.wakeLock.request('screen').catch(() => null);
  memintaKunci = false;
  if (kunciLayar && keadaan !== 'ngobrol' && keadaan !== 'cari') jagaLayar(); // keburu berhenti
}

function videoGagal() {
  berhentiPulih();
  video.putus();
  $('layar-teman').classList.remove('tersambung');
  $('judul').textContent = 'Video tidak tersambung';
  $('catatan').textContent = 'Kalian masih bisa chat di bawah, atau tekan Lanjut.';
}

// Kamera dibuka begitu halaman ini dibuka, supaya orang bisa melihat dirinya dulu. Belum dikirim ke siapa pun.
// Mengembalikan '' kalau menyala. Kalau izinnya masih ditanyakan, ikut menunggu, bukan bertanya dua kali.
let sedangMenyalakan = null;
function nyalakanKamera() {
  return sedangMenyalakan ??= (async () => {
    aturKameraku('menunggu');
    const galat = await video.bukaKamera();
    sedangMenyalakan = null;
    if (statusKamera !== 'menunggu') return galat; // keburu dimatikan
    if (!galat) {
      kameraNyala = true;
      $('tombol-mik').classList.remove('mati');
      $('tombol-kamera').classList.remove('mati');
      try { localStorage.setItem('klop-kamera', 'ya'); } catch { /* penyimpanan dimatikan */ }
    }
    aturKameraku(galat ? 'gagal' : 'nyala', galat);
    if (!galat) $('tombol-balik').hidden = (await video.jumlahKamera()) < 2;
    return galat;
  })();
}

function matikanKamera() {
  aturKameraku('mati');
  video.tutupKamera();
}

// JARAK YANG PAS
// Memenuhi kotak dengan memperbesar video membuat wajah terasa terlalu dekat. Jadi bentuk kotaknya yang mengikuti
// video (lihat #petak di style.css), dan perbesarannya di sini hanya untuk merapikan sisa selisihnya.
function zoomTerbesar(v, potongSamping) {
  const bentuk = v.videoWidth / v.videoHeight;
  if (potongSamping) return bentuk > 1.5 ? 1.34 : 1.1; // video laptop (16:9): sampingnya cuma latar, jadi boleh dipotong
  return bentuk < 1 ? 1.2 : 1.1; // video ponsel tegak: atas dan bawahnya masih longgar
}
function aturBingkai() {
  // Ponsel tegak: kotak teman mengikuti bentuk videonya, sisa tempatnya dipakai chat.
  const teman = $('video-teman');
  const petak = $('petak');
  if (teman.videoWidth) {
    const bentuk = teman.videoWidth / teman.videoHeight;
    petak.style.setProperty('--tinggi-teman', `${Math.ceil(petak.clientWidth / bentuk * zoomTerbesar(teman, true))}px`);
    petak.style.setProperty('--lebar-teman', `${Math.ceil(petak.clientHeight * bentuk * zoomTerbesar(teman, false))}px`);
  }
  for (const v of [$('video-teman'), $('video-aku')]) {
    if (!v.videoWidth || !v.offsetWidth) continue;
    const lebar = v.offsetWidth / v.videoWidth;
    const tinggi = v.offsetHeight / v.videoHeight;
    const penuh = Math.max(lebar, tinggi) / Math.min(lebar, tinggi);
    v.style.setProperty('--zoom', Math.min(penuh, zoomTerbesar(v, tinggi > lebar)));
    // Kalau atas dan bawahnya terpotong, sisakan lebih banyak bagian atas supaya wajah tetap terlihat.
    v.style.transformOrigin = tinggi < lebar ? '50% 35%' : '50% 50%';
  }
}
const pengamatBingkai = new ResizeObserver(aturBingkai);
for (const v of [$('video-teman'), $('video-aku')]) {
  v.addEventListener('resize', aturBingkai);
  pengamatBingkai.observe(v);
}
pengamatBingkai.observe($('petak'));

// Sisa kotak di kiri dan kanan video tegak diisi warna videonya sendiri, bukan pita hitam.
// Gambarnya cuma 24x18 titik lalu ditarik selebar kotak, jadi buram dengan sendirinya dan hampir tanpa beban.
setInterval(() => {
  const v = $('video-teman');
  const kelas = $('layar-teman').classList;
  if (document.hidden || !v.videoWidth || !kelas.contains('tersambung') || kelas.contains('buram') || kelas.contains('tanpa-kamera')) return;
  const { clientWidth: lebar, clientHeight: tinggi } = $('layar-teman');
  const zoom = Number(v.style.getPropertyValue('--zoom')) || 1;
  if (Math.min(lebar / v.videoWidth, tinggi / v.videoHeight) * zoom * v.videoWidth > lebar - 4) return; // kotaknya sudah penuh
  const potong = v.videoWidth * tinggi / lebar; // bagian tengah video, sebentuk kotaknya
  $('latar-teman').getContext('2d').drawImage(v, 0, (v.videoHeight - potong) / 2, v.videoWidth, potong, 0, 0, 24, 18);
}, 400);

// Kameraku mengecil dari petak besar ke pojok, supaya terlihat pindah ke mana. Di laptop tidak pindah, jadi diam.
function masukPojok(dari) {
  const v = $('video-aku');
  const ke = v.getBoundingClientRect();
  if (getComputedStyle($('layar-aku')).display !== 'contents' || !ke.width) return;
  const cermin = v.classList.contains('cermin') ? ' scaleX(-1)' : '';
  const x = dari.left + dari.width / 2 - ke.left - ke.width / 2;
  const y = dari.top + dari.height / 2 - ke.top - ke.height / 2;
  gerak(v, [
    { opacity: .4, transform: `translate(${x}px, ${y}px) scale(${Math.min(dari.height / ke.height, dari.width / ke.width)})${cermin}` },
    { opacity: 1, transform: `translate(0, 0) scale(1)${cermin}` },
  ], 420, 'cubic-bezier(.32, .72, 0, 1)');
}

// Isi petak kameraku sesuai keadaan kameranya.
function aturKameraku(status = statusKamera, galat = galatKamera) {
  statusKamera = status;
  galatKamera = galat;
  const nyala = status === 'nyala';
  const tanpaVideo = sudahMasuk() && !bisaVideo;
  $('alat-aku').hidden = !nyala;
  // Di ponsel tegak, kameraku mengecil jadi kotak kecil di pojok begitu menyala (lihat .pip di style.css).
  const dari = nyala && !$('petak').classList.contains('pip') ? $('layar-aku').getBoundingClientRect() : null;
  $('petak').classList.toggle('pip', nyala);
  if (dari?.width) masukPojok(dari);
  $('petak').classList.toggle('tanpa-aku', tanpaVideo);
  $('kamera-mati').hidden = !nyala || kameraNyala;
  $('label-aku').hidden = !sudahMasuk();
  $('info-kamera').hidden = nyala || tanpaVideo;
  $('info-kamera').querySelector('h2').textContent = { belum: 'Izinkan Klop mengakses kamera', menunggu: 'Izinkan Klop mengakses kamera', gagal: 'Kameramu belum menyala' }[status] ?? 'Kameramu mati';
  // Setelah masuk, penjelasan dan tombolnya sudah ada di petak sebelah.
  $('info-kamera').querySelector('p').textContent = keadaan !== 'kamera' && status === 'gagal' ? galat
    : status === 'belum' && DALAM_APLIKASI ? `Kamu membuka Klop di dalam aplikasi lain. Supaya kameranya jalan, buka ${location.host} di Chrome atau Safari.` : '';
  $('nyalakan').hidden = keadaan === 'kamera' || status === 'menunggu';
}

// Dipanggil setelah masuk: kameranya harus menyala dulu sebelum mulai mencari.
async function bukaKamera() {
  if (statusKamera === 'nyala') return lanjutSetelahMasuk();
  ubahKeadaan('kamera', 'Izinkan Klop mengakses kamera');
  $('tombol-lanjut').disabled = true;
  const galat = await nyalakanKamera();
  if (keadaan !== 'kamera') return; // keburu keluar
  if (galat) ubahKeadaan('kamera', 'Kamera belum menyala', galat);
  else lanjutSetelahMasuk();
}

function lanjutSetelahMasuk() {
  if (langsungCari) { langsungCari = false; return cari(); }
  siap();
}

// Kunjungan pertama: tunggu orangnya menekan tombol, karena izin yang diminta tiba-tiba lebih sering ditolak.
// Setelah pernah mengizinkan, kameranya menyala sendiri.
async function siapkanKamera() {
  const izin = await navigator.permissions?.query({ name: 'camera' }).then((p) => p.state, () => 'prompt') ?? 'prompt';
  let pernah = false;
  try { pernah = localStorage.getItem('klop-kamera') === 'ya'; } catch { /* penyimpanan dimatikan */ }
  if (statusKamera === 'belum' && (izin !== 'prompt' || pernah)) nyalakanKamera();
}

// ---------- Mencari dan berhenti ----------

const BATAS_RAMAI = 20; // jumlah online baru ditampilkan kalau sudah sebanyak ini
const AJAKAN = `Lagi di Klop, ngobrol random sama mahasiswa kampus lain. Masuk bareng yuk: ${location.origin}`;
$('ajak').href = 'https://wa.me/?text=' + encodeURIComponent(AJAKAN);

// Diulang selama mencari: kalau tadi hanya ada orang yang baru saja berpisah denganku, sekarang boleh bertemu lagi.
setInterval(() => { if (keadaan === 'cari' && !document.hidden && !jeda) kirim({ jenis: 'cari', nomor: nomorCari }); }, 15000);

// Selama mencari, logo kampus berjalan supaya terlihat masih bekerja. Kalau lama, tawarkan mengajak teman.
function aturPencarian(mencari) {
  clearTimeout(lamaCari);
  $('jejak-logo').hidden = !mencari;
  $('layar-teman').classList.toggle('mencari', mencari);
  $('ajak').hidden = true;
  if (!mencari) return;
  if (!$('jejak-logo').children.length) {
    const logo = [...daftarKampus].sort(() => Math.random() - 0.5).slice(0, 12);
    // Dua kali, supaya putarannya tidak terlihat putus.
    $('jejak-logo').append(elemen('div', '', ''));
    $('jejak-logo').firstChild.append(...[...logo, ...logo].map((k) => buatLogo(k)));
  }
  lamaCari = setTimeout(() => {
    $('judul').textContent = 'Belum ada yang lain';
    $('catatan').textContent = 'Kami terus mencari. Yuk, kumpul di sini jam 20.00–22.00 WIB.';
    $('ajak').hidden = false;
  }, 15000);
}

// Jangan dipasangkan saat sedang membuka halaman atau aplikasi lain. Lanjut mencari begitu kembali.
document.addEventListener('visibilitychange', () => {
  if (keadaan !== 'cari') return;
  if (!document.hidden) return cari();
  batalJeda();
  nomorCari += 1; // pasangan yang terlanjur ditemukan untuk pencarian sebelumnya diabaikan
  kirim({ jenis: 'berhenti' });
});

function batalJeda() { clearTimeout(jeda); jeda = null; }

function cari() {
  batalJeda();
  video.putus();
  kosongkanChat();
  ubahKeadaan('cari', 'Mencari teman ngobrol');
  nomorCari += 1;
  kirim({ jenis: 'cari', nomor: nomorCari });
}

// ---------- Memastikan sebelum pergi ----------
const PERGI = {
  lanjut: ['Cari teman baru?', 'Ya, cari yang baru', cari],
  berhenti: ['Akhiri obrolan ini?', 'Ya, akhiri', berhenti],
  verifikasi: ['Akhiri obrolan untuk verifikasi?', 'Ya, verifikasi', () => bukaVerifikasi()],
  keluar: ['Keluar dari Klop?', 'Ya, keluar', keluar],
};
let mauPergi = null;

// Sedang ngobrol: tanya dulu. Selain itu langsung dikerjakan.
function pastikanPergi(cara) {
  if (keadaan !== 'ngobrol') return PERGI[cara][2]();
  if ($('dialog-pergi').open) return;
  mauPergi = { cara, sesi };
  $('judul-pergi').textContent = PERGI[cara][0];
  $('info-pergi').textContent = terverifikasiTeman
    ? `Obrolanmu dengan mahasiswa ${kampusTeman.singkat} akan berakhir, dan kalian belum tentu bertemu lagi.`
    : 'Obrolanmu dengan tamu ini akan berakhir, dan kalian belum tentu bertemu lagi.';
  $('ya-pergi').textContent = PERGI[cara][1];
  $('dialog-pergi').returnValue = '';
  $('dialog-pergi').showModal();
}
$('dialog-pergi').addEventListener('close', () => {
  const { cara, sesi: untuk } = mauPergi ?? {};
  mauPergi = null;
  if ($('dialog-pergi').returnValue === 'ya' && keadaan === 'ngobrol' && untuk === sesi) PERGI[cara][2]();
});

// Menutup tab atau memuat ulang: browser yang bertanya.
addEventListener('beforeunload', (e) => { if (keadaan === 'ngobrol') e.preventDefault(); });
// Tombol atau gerakan kembali di ponsel tidak langsung meninggalkan halaman.
let dijaga = false;
function jagaKembali() {
  if (dijaga) return;
  history.pushState({ klop: 'ngobrol' }, '');
  dijaga = true;
}
addEventListener('popstate', () => {
  dijaga = false;
  if (keadaan !== 'ngobrol') return;
  jagaKembali();
  pastikanPergi('berhenti');
});

// ---------- Bukan bot (Cloudflare Turnstile) ----------
// Diminta server sekali per kunjungan, sebelum pencarian pertama. Kebanyakan orang lolos sendiri tanpa menekan apa pun.
let turnstileSiap;
let kotakCek = null;

function muatTurnstile() {
  return turnstileSiap ??= new Promise((jadi, batal) => {
    const skrip = Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true });
    skrip.onload = jadi;
    skrip.onerror = () => { turnstileSiap = null; skrip.remove(); batal(); };
    document.head.append(skrip);
  });
}

async function cekManusia(kunci) {
  ubahKeadaan('cek', 'Memastikan kamu bukan bot');
  const gagal = () => { if (keadaan === 'cek') siap('Pemeriksaan gagal dimuat', 'Matikan pemblokir iklan kalau ada, lalu tekan Mulai lagi.'); };
  try { await muatTurnstile(); } catch { return gagal(); }
  if (keadaan !== 'cek' || kotakCek !== null) return; // keburu dihentikan
  $('cek-manusia').hidden = false;
  kotakCek = turnstile.render('#cek-manusia', {
    sitekey: kunci, action: 'cari', language: 'id', theme: 'light',
    size: $('layar-teman').offsetWidth < 330 ? 'compact' : 'normal',
    appearance: 'interaction-only', // kotaknya hanya muncul kalau orangnya memang perlu menekan sesuatu
    callback: (token) => kirim({ jenis: 'manusia', token }),
    'error-callback': () => { gagal(); return true; },
  });
}

function tutupCek() {
  if (kotakCek !== null) turnstile.remove(kotakCek);
  kotakCek = null;
  $('cek-manusia').hidden = true;
}

function berhenti() {
  batalJeda();
  video.putus();
  kirim({ jenis: 'berhenti' });
  kosongkanChat();
  siap();
}

// ---------- Pesan dari server ----------

const terima = {
  masuk(d) {
    if (d.ingat) simpanIngatan(d.ingat);
    if (d.ingatTamu) simpanIngatanTamu(d.ingatTamu);
    if (menyambung) return tersambungLagi(d);
    kampusAku = d.aku.kampus;
    terverifikasiAku = Boolean(d.aku.terverifikasi);
    genderAku = d.aku.gender ?? null;
    isiLabel('label-aku', kampusAku, terverifikasiAku, genderAku);
    sesi = null;
    $('layar-masuk').close();
    kosongkanChat();
    kirimLaporanTertunda();
    bisaVideo = d.bisaVideo;
    aturKeluar();
    if (bisaVideo) { periksa.siapkan(); bukaKamera(); }
    else { matikanKamera(); lanjutSetelahMasuk(); }
  },
  gagal(d) {
    const dariTamu = Boolean(d.tamu) && !$('layar-masuk').open;
    if (d.ulang) lepasAkun();
    const diusir = sudahMasuk();
    if (diusir) matikanKamera();
    if (dariTamu) return keTamu('Tidak bisa masuk', d.teks);
    $('galat').textContent = d.teks;
    if (keadaan !== 'tamu') keTamu();
    bukaJendelaMasuk();
    $('galat').scrollIntoView({ block: 'nearest' });
  },
  cekManusia(d) { if (keadaan === 'cari') cekManusia(d.kunci); },
  manusia(d) {
    if (keadaan !== 'cek') return;
    if (d.lolos) cari();
    else siap('Pemeriksaan belum berhasil', 'Tekan Mulai untuk mencoba lagi.');
  },
  online(d) { gulir($('online'), d.jumlah >= BATAS_RAMAI ? d.jumlah + ' online' : ''); },
  ketemu(d) {
    if (d.nomor !== nomorCari) return; // hasil pencarian yang sudah dibatalkan
    if (keadaan !== 'cari') return kirim({ jenis: 'berhenti' });
    batalJeda();
    sesi = d.sesi;
    berhentiPulih();
    ubahKeadaan('ngobrol', bisaVideo ? 'Menyambungkan' : 'Terhubung');
    kampusTeman = d.teman.kampus;
    terverifikasiTeman = Boolean(d.teman.terverifikasi);
    genderTeman = d.teman.gender ?? null;
    isiLabel('label-teman', kampusTeman, terverifikasiTeman, genderTeman);
    const teksGender = genderTeman && GENDER_TEKS[genderTeman] ? ' · ' + GENDER_TEKS[genderTeman] : '';
    tambahSistem(
      terverifikasiTeman ? `Terhubung dengan ${kampusTeman.singkat}${teksGender}` : 'Terhubung dengan tamu (belum terverifikasi)',
      kampusTeman,
      terverifikasiTeman,
    );
    tampilkanTopik(0);
    jagaKembali();
  },
  topik(d) { if (keadaan === 'ngobrol') tampilkanTopik(d.nomor); },
  videoMulai(d) {
    if (keadaan !== 'ngobrol') return;
    clearTimeout(timerPulih);
    $('layar-teman').classList.remove('tersambung');
    video.mulai(d);
    if (!kameraNyala || statusKamera !== 'nyala' || document.hidden) kabariKamera();
  },
  videoGagal() { if (keadaan === 'ngobrol') videoGagal(); },
  sinyal(d) {
    if (typeof d.isi?.kamera !== 'boolean') return video.terimaSinyal(d.isi);
    kameraTemanMati = video.temanMati = !d.isi.kamera;
    temanPindah = kameraTemanMati && d.isi.pindah === true;
    aturLayarTeman();
  },
  pesan(d) { if (keadaan === 'ngobrol') tambahPesan(d.dariku, d.teks); },
  info(d) {
    tambahSistem(d.teks);
    // Pesannya ditolak server: kembalikan ke kotak tulis, supaya tidak perlu diketik ulang.
    if (d.kembali && d.kembali === pesanTerakhir && !$('teks').value && keadaan === 'ngobrol') $('teks').value = d.kembali;
    if (chatTerlipat) kabari(d.teks, false);
  },
  // Koneksi teman putus. Videonya sering tetap jalan, karena tidak lewat server ini.
  temanPutus(d) {
    if (keadaan !== 'ngobrol' || d.sesi !== sesi) return;
    temanTerputus = true;
    tambahSistem('Koneksi temanmu terganggu. Menunggunya menyambung lagi.');
  },
  temanKembali(d) {
    if (keadaan !== 'ngobrol' || d.sesi !== sesi) return;
    if (temanTerputus) tambahSistem('Temanmu tersambung lagi.');
    berhentiPulih();
    if (!video.lancar()) pulihkanVideo();
  },
  temanPergi(d) {
    if (keadaan !== 'ngobrol' || (d.sesi && d.sesi !== sesi)) return;
    video.putus();
    if ($('dialog-lapor').open) return siap('Teman ngobrolmu pergi', 'Laporanmu tetap bisa dikirim.');
    // Jangan pasangkan orang yang sedang tidak melihat halaman ini.
    if (document.hidden) return siap('Pencarian dijeda', 'Teman ngobrolmu pergi saat kamu membuka halaman lain.');
    ubahKeadaan('cari', 'Teman ngobrolmu pergi', 'Mencari yang baru');
    jeda = setTimeout(() => {
      jeda = null;
      if (document.hidden) siap('Pencarian dijeda', 'Teman ngobrolmu pergi saat kamu membuka halaman lain.');
      else cari();
    }, 1200);
  },
  dilaporkan() {
    sesi = null;
    aturLapor();
    if (keadaan === 'cari' || keadaan === 'cek') return tambahSistem('Laporan terkirim.'); // sudah mencari orang lain, jangan dihentikan
    video.putus();
    kosongkanChat();
    siap('Laporan terkirim', 'Kalian tidak akan dipertemukan lagi selama laporan ini berlaku. Tekan Mulai untuk bertemu orang lain.');
  },
};

function kirim(data) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
// false selama koneksinya putus atau server belum mengenali kita lagi: apa pun yang dikirim akan hilang.
const tersambungServer = () => ws?.readyState === WebSocket.OPEN && !menyambung && sudahMasuk();

// Laporan tidak boleh hilang karena sinyal. Kalau sedang putus, dikirim begitu tersambung lagi.
let laporanTertunda = null;
function kirimLaporanTertunda() {
  if (laporanTertunda) kirim(laporanTertunda);
  laporanTertunda = null;
}

// Kode penutup 4000 memberi tahu server bahwa ini bukan pergi, hanya mengganti koneksi.
function lepasKoneksi(kode = 1000) {
  clearTimeout(tungguPong);
  tungguPong = null;
  if (!ws) return;
  ws.onopen = ws.onmessage = ws.onclose = null;
  ws.close(kode);
  ws = null;
}

let dataTerakhir; // dipakai lagi saat menyambung ulang
function sambung(dataMasuk) {
  lepasKoneksi(menyambung ? 4000 : 1000);
  dataTerakhir = dataMasuk;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => kirim({ jenis: 'masuk', versi: 2, ...dataMasuk });
  ws.onmessage = (e) => {
    clearTimeout(tungguPong);
    tungguPong = null;
    if (e.data === 'pong') return;
    const data = JSON.parse(e.data);
    terima[data.jenis]?.(data);
  };
  ws.onclose = () => {
    if (sudahMasuk()) return sambungLagi();
    if (keadaan !== 'tamu') keTamu('Koneksi terputus', 'Tekan Mulai untuk menyambung lagi.');
    else if ($('layar-masuk').open && !$('galat').textContent) $('galat').textContent = 'Koneksi terputus. Coba lagi.';
  };
}

// ---------- Menyambung lagi ----------
// Sinyal hilang sebentar atau pindah dari WiFi ke data tidak boleh melempar orang keluar. Obrolannya ditahan server 20 detik.
const BATAS_SAMBUNG = 60000;
let menyambung = null; // { sejak, kali, timer } selama koneksinya putus
let tungguPong = null;

function sambungLagi() {
  lepasKoneksi(4000);
  if (!menyambung) {
    menyambung = { sejak: Date.now(), kali: 0 };
    if (keadaan === 'ngobrol') tambahSistem('Koneksimu terputus. Sedang menyambung lagi.');
    if (keadaan === 'cari') $('catatan').textContent = 'Koneksimu terputus. Sedang menyambung lagi.';
  }
  // Selama halamannya tidak dilihat, waktunya tidak dihitung: ponsel memang menidurkan halaman ini.
  if (document.hidden) menyambung.sejak = Date.now();
  if (Date.now() - menyambung.sejak > BATAS_SAMBUNG) return keTamu('Koneksi terputus', 'Periksa internetmu, lalu tekan Mulai untuk menyambung lagi.');
  clearTimeout(menyambung.timer);
  menyambung.timer = setTimeout(() => {
    sambung({
      ...dataTerakhir,
      tiket: dataTerakhir.tamu ? undefined : (tiket ?? dataTerakhir.tiket),
      tiketTamu: dataTerakhir.tamu ? (tiketTamu ?? dataTerakhir.tiketTamu) : undefined,
      sambung: keadaan === 'ngobrol' ? sesi : undefined,
    });
    menyambung.timer = setTimeout(sambungLagi, 8000); // koneksi baru ini juga tidak menjawab
  }, [200, 1000, 2000, 3000][menyambung.kali++] ?? 4000);
}

function berhentiSambung() {
  clearTimeout(menyambung?.timer);
  menyambung = null;
}

function tersambungLagi(d) {
  berhentiSambung();
  kirimLaporanTertunda();
  if (keadaan === 'cari' && !jeda && !document.hidden) return cari();
  if (keadaan !== 'ngobrol') { if (d.lanjut) kirim({ jenis: 'berhenti' }); return; } // diakhiri selama koneksinya putus
  if (!d.lanjut) return terima.temanPergi({ sesi });
  tambahSistem('Tersambung lagi.');
  berhentiPulih();
  kabariKamera();
  if (!video.lancar()) pulihkanVideo();
}

// Koneksi yang mati mendadak sering tidak dilaporkan browser. Kalau "ping" tidak dibalas, anggap putus.
function cekKoneksi(batas = 6000) {
  if (ws?.readyState !== WebSocket.OPEN) { if (menyambung) { clearTimeout(menyambung.timer); sambungLagi(); } return; }
  ws.send('ping');
  tungguPong ??= setTimeout(() => { tungguPong = null; if (sudahMasuk()) sambungLagi(); }, batas);
}
setInterval(() => cekKoneksi(10000), 20000);
addEventListener('online', () => cekKoneksi(3000));

// ---------- Tombol dan formulir ----------

// Kampus dan email harus cocok. Kalau kampus belum dipilih, diisi otomatis dari email.
let dipilihSendiri = false;
const ATURAN = '2026-12-30'; // tanggal di halaman /aturan. Ganti kalau aturannya berubah, supaya semua orang menyetujuinya lagi.
let caraMasuk = { google: null, email: false, kode: true };
let tiket = null; // bukti bahwa email itu benar milik orang ini: dari Google, atau dari kunjungan sebelumnya
let pakaiEmail = false; // memilih kode email, bukan Google
let kodeUntuk = ''; // email yang terakhir dikirimi kode
const pilihan = pilihKampus({
  input: $('kampus'),
  daftar: $('daftar-kampus'),
  tanda: $('tanda-kampus'),
  berubah(kampus, manual) {
    dipilihSendiri = manual && Boolean(kampus);
    $('email').placeholder = kampus?.domain ? `nama@${kampus.domain}` : 'nama@students.unnes.ac.id';
    cekEmail();
  },
});

function cekEmail() {
  const dariEmail = kampusDariEmail($('email').value);
  const diDaftar = daftarKampus.find((k) => k.kunci === dariEmail?.kunci) ?? null;
  if (dariEmail && !dipilihSendiri && pilihan.nilai()?.kunci !== diDaftar?.kunci) return pilihan.pilih(diDaftar, false);
  const dipilih = pilihan.nilai();
  const beda = dariEmail && dipilih && !tanpaDomain(dipilih.kunci) && dipilih.kunci !== dariEmail.kunci;
  const domainLain = dariEmail && dipilih && tanpaDomain(dipilih.kunci) && dariEmail.lengkap !== dariEmail.domain;
  $('info-kampus').textContent = domainLain ? 'Dari emailmu, kampusmu: ' + dariEmail.lengkap : beda ? `Email ini dari ${dariEmail.singkat}, bukan ${dipilih.singkat}.` : dariEmail && !diDaftar ? 'Kampusmu: ' + dariEmail.lengkap : '';
  $('info-kampus').classList.toggle('salah', Boolean(beda));
  $('kampus').setCustomValidity('');
  $('email').setCustomValidity('');
  // Kotak email tersembunyi saat memakai Google, jadi tandai kotak kampusnya.
  $($('baris-email').hidden ? 'kampus' : 'email').setCustomValidity(beda ? 'Email dan kampus yang dipilih tidak cocok.' : '');

  if (caraMasuk.google && !tiket && BUKAN_GOOGLE.has(dipilih?.kunci)) {
    if (caraMasuk.email) {
      if (!pakaiEmail) { pakaiEmail = true; aturMasuk(); }
      if (!beda) $('info-kampus').textContent = `Email ${dipilih.singkat} tidak memakai Google, jadi masuk dengan email.`;
    } else {
      const cara = elemen('a', '', 'Lihat caranya');
      Object.assign(cara, { href: 'https://support.google.com/accounts/answer/27441?hl=id', target: '_blank', rel: 'noopener' });
      $('info-kampus').append(`Email ${dipilih.singkat} tidak memakai Google. Buat dulu akun Google gratis dengan email kampusmu. `, cara);
    }
  }
}
$('email').addEventListener('input', cekEmail);
cekEmail();

// Server menentukan cara masuknya: tombol Google, kode email, atau email yang diketik saja (untuk uji coba).
async function siapkanMasuk() {
  try {
    const jawab = await fetch('/api/masuk', { signal: AbortSignal.timeout(10000) });
    if (!jawab.ok) return false;
    caraMasuk = await jawab.json();
  } catch { return false; } // tanpa sinyal: dicoba lagi saat menekan Mulai
  pakaiEmail = !caraMasuk.google;
  if (caraMasuk.google || caraMasuk.email) {
    const ingatan = bacaIngatan();
    if (ingatan) {
      $('kode').value = ingatan.kode ?? '';
      if (tanpaDomain(ingatan.kampus)) kampusIngatan = ingatan.kampus;
      aturGender(ingatan.gender ?? '');
      $('dewasa').checked = ingatan.setuju === ATURAN;
      pakaiAkun(ingatan.tiket, ingatan.email);
    }
  }
  aturMasuk();
  return true;
}
let siapMasuk = siapkanMasuk();

// Tombol Mulai saat belum masuk: langsung mulai sebagai tamu tanpa daftar, atau otomatis masuk kalau punya akun terverifikasi yang diingat.
async function mulaiMasuk() {
  periksa.siapkan(); // pemeriksa videonya diunduh selagi menyambung
  if (keadaan !== 'tamu') return; // tombolnya ditekan dua kali
  $('galat').textContent = '';
  if (!await siapMasuk && !await (siapMasuk = siapkanMasuk())) {
    if (keadaan === 'tamu') ubahKeadaan('tamu', 'Klop belum bisa dihubungi', 'Periksa internetmu, lalu tekan Mulai lagi.');
    return;
  }
  if (keadaan !== 'tamu') return;
  if (tiket && $('form-masuk').checkValidity()) {
    ubahKeadaan('masuk', 'Sebentar', 'Masuk sebagai ' + $('email').value);
    return kirimMasuk(true);
  }
  ubahKeadaan('masuk', 'Sebentar', 'Menyambungkan ke Klop');
  kirimMasukTamu(true);
}

// Tombol Verifikasi di bagian atas: buka jendela masuk email kampus kapan saja untuk mendapatkan lencana terverifikasi.
async function bukaVerifikasi() {
  langsungCari = false;
  if (keadaan === 'ngobrol' || keadaan === 'cari' || keadaan === 'cek') berhenti();
  $('galat').textContent = '';
  if (!await siapMasuk && !await (siapMasuk = siapkanMasuk())) {
    $('galat').textContent = 'Klop belum bisa dihubungi. Periksa internetmu, lalu coba lagi.';
  }
  bukaJendelaMasuk();
}

// Daftar lengkapnya besar, jadi baru diunduh saat akan dipakai.
let lengkapDimuat;
function muatLengkap() {
  lengkapDimuat ??= import('../shared/kampus-lengkap.js').then((isi) => {
    pasangLengkap(isi);
    pilihan.segarkan();
    cekEmail();
  }).catch(() => { lengkapDimuat = null; }); // gagal diunduh: kampus utamanya tetap bisa dipilih
}

function bukaJendelaMasuk() {
  muatLengkap();
  if (!$('layar-masuk').open) $('layar-masuk').showModal();
  muatTombolGoogle();
  if (DALAM_APLIKASI && caraMasuk.google && !tiket && !$('galat').textContent) $('galat').textContent = `Google menolak login dari browser di dalam aplikasi. Buka ${location.host} di Chrome atau Safari${caraMasuk.email ? ', atau masuk dengan email' : ''}.`;
}

// Google baru dihubungi saat jendela masuk dibuka.
let googleDimuat = false;
function muatTombolGoogle() {
  if (!caraMasuk.google || googleDimuat) return;
  googleDimuat = true;
  const skrip = document.createElement('script');
  skrip.src = 'https://accounts.google.com/gsi/client?hl=id';
  skrip.onerror = () => { googleDimuat = false; skrip.remove(); if (!tiket) $('galat').textContent = 'Tombol Google gagal dimuat. Matikan pemblokir iklan, lalu muat ulang halaman ini.'; };
  skrip.onload = () => {
    google.accounts.id.initialize({ client_id: caraMasuk.google, callback: terimaAkun });
    google.accounts.id.renderButton($('tombol-google'), {
      theme: 'outline', shape: 'pill', size: 'large', text: 'signin_with', locale: 'id',
      width: Math.min(400, $('form-masuk').clientWidth),
    });
  };
  document.head.append(skrip);
}

// Tampilkan hanya kotak yang sedang dibutuhkan.
function aturMasuk() {
  const hanyaDiketik = !caraMasuk.google && !caraMasuk.email;
  const isiEmail = !tiket && pakaiEmail;
  const kodeTerkirim = isiEmail && caraMasuk.email && kodeUntuk !== '' && kodeUntuk === $('email').value.trim();
  $('baris-kode').hidden = !caraMasuk.kode;
  $('kode').required = caraMasuk.kode;
  $('masuk-google').hidden = !caraMasuk.google || Boolean(tiket);
  $('buka-email').hidden = !caraMasuk.email || pakaiEmail;
  $('baris-email').hidden = !isiEmail;
  $('email').required = isiEmail;
  $('kirim-kode').hidden = !isiEmail || !caraMasuk.email;
  $('baris-kode-email').hidden = $('info-kode').hidden = !kodeTerkirim;
  $('kode-email').required = kodeTerkirim;
  $('akun').hidden = !tiket;
  aturKeluar();
  $('tombol-masuk').disabled = !(tiket || hanyaDiketik || (kodeTerkirim && /^\d{6}$/.test($('kode-email').value)));
}

function aturKeluar() {
  const diingat = typeof tiket === 'string' && tiket.startsWith('klop.') && $('form-masuk').checkValidity();
  const terverifikasi = terverifikasiAku || (!sudahMasuk() && diingat);
  const kampusTerverifikasi = terverifikasiAku ? kampusAku : kampusDariEmail($('email').value);
  $('tombol-verifikasi').hidden = terverifikasi;
  $('keluar').hidden = !terverifikasi;
  $('status-akun').hidden = !terverifikasi || !kampusTerverifikasi;
  if (terverifikasi && kampusTerverifikasi) {
    $('status-akun').replaceChildren(buatLencanaVerifikasi(), elemen('span', '', kampusTerverifikasi.singkat));
  }
}

function terimaAkun({ credential }) {
  // Dibaca hanya untuk ditampilkan. Yang menentukan sah atau tidaknya adalah server.
  const isi = Uint8Array.from(atob(credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (h) => h.charCodeAt(0));
  const { email } = JSON.parse(new TextDecoder().decode(isi));
  if (!kampusDariEmail(email)) {
    $('galat').textContent = `${email} bukan email kampus. Pilih akun Google kampusmu.`;
    return;
  }
  $('galat').textContent = '';
  pakaiAkun(credential, email);
}

function pakaiAkun(bukti, email) {
  tiket = bukti;
  $('akun').querySelector('strong').textContent = email;
  $('email').value = email;
  aturMasuk();
  cekEmail();
}

function lepasAkun() {
  tiket = null;
  kampusIngatan = undefined;
  try { localStorage.removeItem('klop-masuk'); } catch { /* penyimpanan dimatikan */ }
  pakaiEmail = !caraMasuk.google;
  $('email').value = $('kode-email').value = kodeUntuk = '';
  aturMasuk();
  cekEmail();
}

function genderTerpilih() { return document.querySelector('input[name="gender"]:checked')?.value ?? ''; }
function aturGender(g) { for (const r of document.querySelectorAll('input[name="gender"]')) r.checked = r.value === g; }

// Tanda pengenal dari server, disimpan hanya di browser ini supaya tidak perlu Google atau kode tiap kali masuk.
function simpanIngatan(bukti) {
  const email = $('email').value.trim();
  try { localStorage.setItem('klop-masuk', JSON.stringify({ tiket: bukti, email, kampus: kampusTerpilih(), gender: genderTerpilih(), kode: $('kode').value.trim(), setuju: ATURAN })); } catch { /* penyimpanan dimatikan */ }
  $('kode-email').value = kodeUntuk = '';
  pakaiAkun(bukti, email);
}
// Nama kampus yang domainnya belum dikenal harus ikut diingat. Yang lain bisa dibaca dari emailnya.
let kampusIngatan;
function kampusTerpilih() { return pilihan.nilai()?.kunci ?? kampusIngatan; }
function bacaIngatan() {
  try {
    const ingatan = JSON.parse(localStorage.getItem('klop-masuk'));
    return typeof ingatan.tiket === 'string' && kampusDariEmail(ingatan.email) ? ingatan : null;
  } catch { return null; }
}
function simpanIngatanTamu(bukti) {
  tiketTamu = bukti;
  try { localStorage.setItem('klop-tamu', bukti); } catch { /* penyimpanan dimatikan */ }
}
function bacaIngatanTamu() {
  try {
    const bukti = localStorage.getItem('klop-tamu');
    return typeof bukti === 'string' && bukti.startsWith('tamu.') ? bukti : null;
  } catch { return null; }
}

async function mintaKode() {
  if (![$('kode'), $('email')].every((kotak) => kotak.reportValidity())) return;
  const email = $('email').value.trim();
  $('galat').textContent = '';
  $('kirim-kode').disabled = true;
  $('kirim-kode').textContent = 'Mengirim';
  let galat;
  try {
    const jawab = await fetch('/api/kode', { method: 'POST', body: JSON.stringify({ email, kode: $('kode').value.trim() }) });
    galat = (await jawab.json()).galat;
  } catch { galat = 'Server tidak bisa dihubungi. Coba lagi.'; }
  $('kirim-kode').textContent = 'Kirim kode';
  if (galat) {
    $('kirim-kode').disabled = false;
    $('galat').textContent = galat;
    return;
  }
  kodeUntuk = email;
  $('kode-email').value = '';
  $('info-kode').textContent = `Kode dikirim ke ${email} lewat layanan Resend. Berlaku 10 menit. Belum masuk? Cek folder spam.`;
  aturMasuk();
  $('kode-email').focus();
  // Server hanya mengirim sekali semenit.
  const selesai = Date.now() + 60000;
  const hitung = setInterval(() => {
    const sisa = Math.ceil((selesai - Date.now()) / 1000);
    $('kirim-kode').textContent = sisa > 0 ? `Kirim ulang (${sisa} detik)` : 'Kirim ulang';
    if (sisa > 0) return;
    clearInterval(hitung);
    $('kirim-kode').disabled = false;
  }, 500);
}

$('tombol-verifikasi').replaceChildren(buatLencanaVerifikasi(), elemen('span', '', 'Verifikasi'));
$('tombol-verifikasi').addEventListener('click', () => pastikanPergi('verifikasi'));
$('buka-email').addEventListener('click', () => { pakaiEmail = true; aturMasuk(); $('email').focus(); });
$('kirim-kode').addEventListener('click', mintaKode);
$('email').addEventListener('input', aturMasuk);
$('email').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || $('kirim-kode').hidden) return;
  e.preventDefault();
  if (!$('kirim-kode').disabled) mintaKode();
});
$('kode-email').addEventListener('input', () => {
  $('kode-email').value = $('kode-email').value.replace(/\D/g, '');
  aturMasuk();
});
$('ganti-akun').addEventListener('click', lepasAkun);
$('tutup-masuk').addEventListener('click', () => $('layar-masuk').close());
$('layar-masuk').addEventListener('click', (e) => { if (e.target === $('layar-masuk')) $('layar-masuk').close(); });
function keluar() {
  lepasKoneksi();
  laporanTertunda = null;
  lepasAkun();
  try { localStorage.removeItem('klop-kamera'); } catch { /* penyimpanan dimatikan */ }
  aturGender('');
  $('dewasa').checked = false;
  keTamu();
  matikanKamera();
}
$('keluar').addEventListener('click', () => pastikanPergi('keluar'));

function kirimMasukTamu(autoCari = false) {
  langsungCari = autoCari;
  $('galat').textContent = '';
  berhentiSambung();
  sambung({ tamu: true, tiketTamu });
}

function kirimMasuk(autoCari = false) {
  langsungCari = autoCari;
  $('galat').textContent = '';
  berhentiSambung();
  sambung({ kampus: kampusTerpilih(), gender: genderTerpilih(), email: $('email').value.trim(), tiket, kodeEmail: tiket ? undefined : $('kode-email').value, kode: $('kode').value.trim(), dewasa: $('dewasa').checked });
}
$('form-masuk').addEventListener('submit', (e) => { e.preventDefault(); kirimMasuk(false); });

$('form-pesan').addEventListener('submit', (e) => {
  e.preventDefault();
  const teks = $('teks').value.trim();
  if (!teks || !bisaKirim()) return; // belum tersambung: tulisannya tetap di kotak
  pesanTerakhir = teks;
  kirim({ jenis: 'pesan', teks });
  $('teks').value = '';
});
// Menekan Kirim jangan mengambil fokus dari kotak tulis, supaya papan ketik ponsel tidak menutup tiap kali mengirim.
$('form-pesan').querySelector('button').addEventListener('mousedown', (e) => e.preventDefault());

let pesanTerakhir = '';
const BELUM_TERSAMBUNG = 'Belum terkirim. Koneksimu masih menyambung lagi.';
function bisaKirim() {
  if (tersambungServer()) return true;
  if ($('pesan').lastChild?.textContent !== BELUM_TERSAMBUNG) tambahSistem(BELUM_TERSAMBUNG);
  return false;
}

$('reaksi').addEventListener('click', (e) => {
  if (!e.target.closest('button')) return;
  if (bisaKirim()) kirim({ jenis: 'pesan', teks: e.target.closest('button').textContent });
  bukaReaksi(false);
});
// Di ponsel, reaksinya disimpan di balik satu tombol supaya tidak memakan tempat.
function bukaReaksi(buka) {
  $('reaksi').classList.toggle('buka', buka);
  $('buka-reaksi').ariaExpanded = String(buka);
}
$('buka-reaksi').addEventListener('click', () => bukaReaksi(!$('reaksi').classList.contains('buka')));
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#reaksi, #buka-reaksi')) bukaReaksi(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') bukaReaksi(false); });
$('tombol-lanjut').addEventListener('click', () => (keadaan === 'tamu' ? mulaiMasuk() : keadaan === 'kamera' ? bukaKamera() : pastikanPergi('lanjut')));
$('tombol-berhenti').addEventListener('click', () => pastikanPergi('berhenti'));
// Di tengah obrolan, menyalakan kamera lagi tidak boleh memutus temannya.
$('nyalakan').addEventListener('click', () => (keadaan === 'ngobrol' ? pulihkanKameraku(true) : nyalakanKamera()));
$('tombol-mik').addEventListener('click', () => $('tombol-mik').classList.toggle('mati', !video.ganti('audio')));
$('tombol-kamera').addEventListener('click', () => {
  kameraNyala = video.ganti('video');
  $('tombol-kamera').classList.toggle('mati', !kameraNyala);
  aturKameraku();
  if (keadaan === 'ngobrol') kabariKamera();
});
$('tombol-balik').addEventListener('click', async () => {
  $('tombol-balik').disabled = $('tombol-kamera').disabled = true;
  const berhasil = await video.balikKamera();
  $('tombol-balik').disabled = $('tombol-kamera').disabled = false;
  if (!berhasil && sudahMasuk()) tambahSistem('Kamera yang lain tidak bisa dibuka.');
});
let sesiDilaporkan;
$('tombol-lapor').addEventListener('click', () => {
  sesiDilaporkan = sesi;
  if (keadaan === 'cari') berhenti(); // jangan sampai bertemu orang baru saat sedang mengisi laporan
  $('dialog-lapor').returnValue = '';
  $('dialog-lapor').showModal();
});
$('dialog-lapor').addEventListener('close', () => {
  const alasan = $('dialog-lapor').returnValue;
  if (!alasan) return;
  laporanTertunda = { jenis: 'lapor', alasan, sesi: sesiDilaporkan };
  if (tersambungServer()) return kirimLaporanTertunda();
  tambahSistem('Laporanmu dikirim begitu koneksimu tersambung lagi.');
});

keTamu();
siapkanKamera();
