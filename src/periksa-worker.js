// PEMERIKSA GAMBAR (berjalan di belakang layar, supaya video dan chat tetap lancar)
// Menerima gambar kecil 224x224, menjawab dengan angka 0 sampai 1: seberapa mungkin itu konten seksual.
// Gambarnya tidak pernah keluar dari perangkat ini.
// Model: NSFWJS MobileNetV2Mid, lisensi MIT, https://github.com/infinitered/nsfwjs
import * as tf from '@tensorflow/tfjs-core';
import { loadGraphModel } from '@tensorflow/tfjs-converter';
import '@tensorflow/tfjs-backend-webgl';

// Urutan jawaban model: 0 gambar, 1 kartun porno, 2 biasa, 3 porno, 4 seksi (misalnya baju renang).
// Yang dihitung hanya 1 dan 3.
let model;
const nilai = (piksel) => tf.tidy(() => {
  const gambar = tf.div(tf.cast(tf.browser.fromPixels(piksel), 'float32'), 255);
  return model.predict(tf.expandDims(gambar));
});

const siap = (async () => {
  if (!await tf.setBackend('webgl').catch(() => false)) {
    await import('@tensorflow/tfjs-backend-cpu'); // cadangan, hanya diunduh kalau perlu
    await tf.setBackend('cpu');
  }
  model = await loadGraphModel('/model/model.json');
  await nilai(new ImageData(224, 224)).data(); // pemanasan, supaya pemeriksaan pertama cepat
})();
siap.then(() => postMessage({ siap: true }), (galat) => postMessage({ galat: String(galat) }));

onmessage = async ({ data }) => {
  try {
    await siap;
    const hasil = nilai(data.piksel);
    const angka = await hasil.data();
    hasil.dispose();
    // Kelima angkanya selalu berjumlah 1. Kalau tidak, akselerasi grafisnya terputus (sering di ponsel setelah pindah aplikasi)
    // dan hasilnya tidak bisa dipercaya. Lapor galat, supaya dimuat ulang.
    if (!(Math.abs(angka.reduce((a, b) => a + b, 0) - 1) < 0.05)) throw new Error('Hasil pemeriksa tidak masuk akal');
    postMessage({ id: data.id, skor: angka[1] + angka[3] });
  } catch (galat) { postMessage({ id: data.id, galat: String(galat) }); }
};
