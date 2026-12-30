// Pertanyaan pembuka. Keduanya melihat pertanyaan yang sama saat baru dipasangkan.
// Tambah atau ganti sesukamu. Hindari yang meminta data pribadi, seperti nama, alamat, atau nomor telepon.
export const PERTANYAAN = [
  'Makanan paling enak dekat kampusmu apa?',
  'Lebih pilih kuliah jam 7 pagi atau jam 5 sore?',
  'Mata kuliah apa yang paling bikin pusing?',
  'Kalau bisa pindah jurusan sehari, mau coba jurusan apa?',
  'Lagu apa yang lagi sering kamu putar?',
  'Tim nugas di kafe, di kos, atau di perpustakaan?',
  'Hal paling lucu yang pernah kejadian di kelasmu?',
  'Kota mana yang paling ingin kamu datangi?',
  'Film atau serial terakhir yang kamu tonton apa?',
  'Bubur ayam diaduk atau tidak?',
  'Satu hal yang cuma mahasiswa kampusmu yang paham?',
  'Kegiatan kampus apa yang paling seru sejauh ini?',
  'Kalau libur sebulan, mau ngapain?',
  'Kopi, teh, atau es jeruk?',
  'Skill apa yang lagi pengin kamu pelajari?',
  'Kata daerahmu yang susah dijelaskan ke orang lain apa?',
  'Tim begadang atau tim bangun subuh?',
  'Makanan khas kotamu yang wajib dicoba apa?',
  'Olahraga atau hobi apa yang lagi kamu jalani?',
  'Dosen favoritmu orangnya seperti apa?',
  'Tugas paling aneh yang pernah kamu dapat?',
  'Kalau punya warung sendiri, mau jual apa?',
  'Game apa yang paling lama kamu mainkan?',
  'Hal kecil apa yang bikin harimu enak?',
];

// Angka awal diambil dari penanda obrolan, jadi kedua orang mendapat pertanyaan yang sama.
export const pertanyaanKe = (sesi, nomor) => PERTANYAAN[(parseInt(sesi.slice(0, 8), 16) + nomor) % PERTANYAAN.length];
