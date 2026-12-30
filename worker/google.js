// MASUK DENGAN GOOGLE
// Setelah orang masuk, Google memberi browser sebuah "tiket" yang ditandatangani Google.
// Di sini tanda tangannya diperiksa, supaya tidak ada yang bisa mengaku-aku memakai email orang lain.
const ALAMAT_KUNCI = 'https://www.googleapis.com/oauth2/v3/certs';
let kunci = []; // kunci resmi Google, disimpan sementara
let berlaku = 0;
let terakhirAmbil = 0;

const urai = (teks) => Uint8Array.from(atob(teks.replace(/-/g, '+').replace(/_/g, '/')), (h) => h.charCodeAt(0));
const bacaJson = (teks) => JSON.parse(new TextDecoder().decode(urai(teks)));

async function cariKunci(kid) {
  const ada = () => kunci.find((k) => k.kid === kid);
  const kedaluwarsa = Date.now() > berlaku;
  // Google mengganti kuncinya berkala. Kunci yang belum dikenal boleh memicu pengambilan ulang, paling sering tiap menit.
  if (kedaluwarsa || (!ada() && Date.now() - terakhirAmbil > 60000)) {
    terakhirAmbil = Date.now();
    const jawab = await fetch(ALAMAT_KUNCI);
    if (!jawab.ok) throw new Error('Kunci Google tidak bisa diambil: ' + jawab.status);
    kunci = (await jawab.json()).keys;
    const umur = Number(jawab.headers.get('Cache-Control')?.match(/max-age=(\d+)/)?.[1] ?? 3600);
    berlaku = Date.now() + umur * 1000;
  }
  return ada();
}

// Mengembalikan { email } kalau tiketnya sah, atau { gagal: 'penjelasan' }.
export async function periksaTiket(tiket, clientId) {
  const ulangi = { gagal: 'Masuk Google-mu sudah kedaluwarsa. Tekan tombol Google lagi.', ulang: true };
  let kepala, isi, bagian;
  try {
    bagian = String(tiket).split('.');
    if (bagian.length !== 3) return ulangi;
    kepala = bacaJson(bagian[0]);
    isi = bacaJson(bagian[1]);
  } catch { return ulangi; }
  if (kepala.alg !== 'RS256') return ulangi;

  let resmi;
  try { resmi = await cariKunci(kepala.kid); } catch (galat) {
    console.error(galat.message);
    return { gagal: 'Google sedang tidak bisa dihubungi. Coba lagi sebentar.' };
  }
  if (!resmi) return ulangi;
  const cara = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const kunciPublik = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: resmi.n, e: resmi.e }, cara, false, ['verify']);
  let sah = false;
  try { sah = await crypto.subtle.verify(cara, kunciPublik, urai(bagian[2]), new TextEncoder().encode(bagian[0] + '.' + bagian[1])); } catch { /* tanda tangan rusak */ }
  if (!sah) return ulangi;

  if (!['accounts.google.com', 'https://accounts.google.com'].includes(isi.iss)) return ulangi;
  if (isi.aud !== clientId) return ulangi; // tiket untuk aplikasi lain
  if (!(isi.exp * 1000 > Date.now())) return ulangi;
  if (isi.email_verified !== true || typeof isi.email !== 'string') return { gagal: 'Google belum memastikan email itu milikmu.', ulang: true };
  return { email: isi.email };
}
