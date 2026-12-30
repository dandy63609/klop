// Daftar kampus.
// Kunci = kata tepat sebelum ".ac.id" pada email. Contoh: nama@students.unnes.ac.id -> unnes
// Isi   = [nama singkat, nama lengkap]
// Kalau emailnya bukan kunci + ".ac.id", tulis domainnya di belakang. Contoh: UPH memakai uph.edu.
// Mau menambah kampus? Tambah satu baris di sini. Dropdown dan logonya ikut otomatis.
// Ini kampus yang paling sering dicari. Ribuan kampus lain ada di kampus-lengkap.js.
const KAMPUS = {
  // Semarang
  unnes: ['UNNES', 'Universitas Negeri Semarang'],
  undip: ['Undip', 'Universitas Diponegoro'],
  walisongo: ['UIN Walisongo', 'UIN Walisongo Semarang'],
  dinus: ['Udinus', 'Universitas Dian Nuswantoro'],
  unissula: ['Unissula', 'Universitas Islam Sultan Agung'],
  polines: ['Polines', 'Politeknik Negeri Semarang'],
  unika: ['Unika Soegijapranata', 'Universitas Katolik Soegijapranata'],
  usm: ['USM', 'Universitas Semarang'],
  unimus: ['Unimus', 'Universitas Muhammadiyah Semarang'],
  upgris: ['UPGRIS', 'Universitas PGRI Semarang'],
  // Jabodetabek
  ui: ['UI', 'Universitas Indonesia'],
  uinjkt: ['UIN Jakarta', 'UIN Syarif Hidayatullah Jakarta'],
  unj: ['UNJ', 'Universitas Negeri Jakarta'],
  ut: ['UT', 'Universitas Terbuka'],
  gunadarma: ['Gunadarma', 'Universitas Gunadarma'],
  trisakti: ['Trisakti', 'Universitas Trisakti'],
  mercubuana: ['Mercu Buana', 'Universitas Mercu Buana'],
  atmajaya: ['Atma Jaya', 'Universitas Katolik Indonesia Atma Jaya'],
  untar: ['Untar', 'Universitas Tarumanagara'],
  binus: ['Binus', 'Universitas Bina Nusantara'],
  pnj: ['PNJ', 'Politeknik Negeri Jakarta'],
  ipb: ['IPB', 'IPB University'],
  // Jawa Barat dan Banten
  itb: ['ITB', 'Institut Teknologi Bandung'],
  unpad: ['Unpad', 'Universitas Padjadjaran'],
  upi: ['UPI', 'Universitas Pendidikan Indonesia', 'upi.edu'],
  telkomuniversity: ['Tel-U', 'Telkom University'],
  unpar: ['Unpar', 'Universitas Katolik Parahyangan'],
  uinsgd: ['UIN Bandung', 'UIN Sunan Gunung Djati Bandung'],
  unikom: ['Unikom', 'Universitas Komputer Indonesia'],
  unsika: ['Unsika', 'Universitas Singaperbangsa Karawang'],
  untirta: ['Untirta', 'Universitas Sultan Ageng Tirtayasa'],
  // Yogyakarta dan Jawa Tengah
  ugm: ['UGM', 'Universitas Gadjah Mada'],
  uny: ['UNY', 'Universitas Negeri Yogyakarta'],
  uii: ['UII', 'Universitas Islam Indonesia'],
  umy: ['UMY', 'Universitas Muhammadiyah Yogyakarta'],
  'uin-suka': ['UIN Suka', 'UIN Sunan Kalijaga Yogyakarta'],
  upnyk: ['UPN Jogja', 'UPN Veteran Yogyakarta'],
  uad: ['UAD', 'Universitas Ahmad Dahlan'],
  uajy: ['UAJY', 'Universitas Atma Jaya Yogyakarta'],
  usd: ['USD', 'Universitas Sanata Dharma'],
  amikom: ['Amikom', 'Universitas Amikom Yogyakarta'],
  uns: ['UNS', 'Universitas Sebelas Maret'],
  ums: ['UMS', 'Universitas Muhammadiyah Surakarta'],
  unsoed: ['Unsoed', 'Universitas Jenderal Soedirman'],
  untidar: ['Untidar', 'Universitas Tidar'],
  // Jawa Timur
  its: ['ITS', 'Institut Teknologi Sepuluh Nopember'],
  unair: ['Unair', 'Universitas Airlangga'],
  unesa: ['Unesa', 'Universitas Negeri Surabaya'],
  upnjatim: ['UPN Jatim', 'UPN Veteran Jawa Timur'],
  uinsa: ['UINSA', 'UIN Sunan Ampel Surabaya'],
  petra: ['Petra', 'Petra Christian University'],
  ubaya: ['Ubaya', 'Universitas Surabaya'],
  pens: ['PENS', 'Politeknik Elektronika Negeri Surabaya'],
  ub: ['UB', 'Universitas Brawijaya'],
  um: ['UM', 'Universitas Negeri Malang'],
  umm: ['UMM', 'Universitas Muhammadiyah Malang'],
  'uin-malang': ['UIN Malang', 'UIN Maulana Malik Ibrahim Malang'],
  polinema: ['Polinema', 'Politeknik Negeri Malang'],
  unej: ['Unej', 'Universitas Jember'],
  trunojoyo: ['UTM', 'Universitas Trunojoyo Madura'],
  // Bali dan Nusa Tenggara
  unud: ['Unud', 'Universitas Udayana'],
  undiksha: ['Undiksha', 'Universitas Pendidikan Ganesha'],
  unram: ['Unram', 'Universitas Mataram'],
  undana: ['Undana', 'Universitas Nusa Cendana'],
  // Sumatera
  usu: ['USU', 'Universitas Sumatera Utara'],
  unimed: ['Unimed', 'Universitas Negeri Medan'],
  unand: ['Unand', 'Universitas Andalas'],
  unp: ['UNP', 'Universitas Negeri Padang'],
  unri: ['Unri', 'Universitas Riau'],
  'uin-suska': ['UIN Suska', 'UIN Sultan Syarif Kasim Riau'],
  unja: ['Unja', 'Universitas Jambi'],
  unsri: ['Unsri', 'Universitas Sriwijaya'],
  unila: ['Unila', 'Universitas Lampung'],
  itera: ['Itera', 'Institut Teknologi Sumatera'],
  unib: ['Unib', 'Universitas Bengkulu'],
  usk: ['USK', 'Universitas Syiah Kuala'],
  // Kalimantan
  untan: ['Untan', 'Universitas Tanjungpura'],
  ulm: ['ULM', 'Universitas Lambung Mangkurat'],
  unmul: ['Unmul', 'Universitas Mulawarman'],
  itk: ['ITK', 'Institut Teknologi Kalimantan'],
  upr: ['UPR', 'Universitas Palangka Raya'],
  // Sulawesi, Maluku, Papua
  unhas: ['Unhas', 'Universitas Hasanuddin'],
  unm: ['UNM', 'Universitas Negeri Makassar'],
  'uin-alauddin': ['UIN Alauddin', 'UIN Alauddin Makassar'],
  untad: ['Untad', 'Universitas Tadulako'],
  uho: ['UHO', 'Universitas Halu Oleo'],
  unsrat: ['Unsrat', 'Universitas Sam Ratulangi'],
  ung: ['UNG', 'Universitas Negeri Gorontalo'],
  unpatti: ['Unpatti', 'Universitas Pattimura'],
  unkhair: ['Unkhair', 'Universitas Khairun'],
  uncen: ['Uncen', 'Universitas Cenderawasih'],
  unipa: ['Unipa', 'Universitas Papua'],
  // Negeri lainnya
  upnvj: ['UPN Jakarta', 'UPN Veteran Jakarta'],
  polban: ['Polban', 'Politeknik Negeri Bandung'],
  unsil: ['Unsil', 'Universitas Siliwangi'],
  unima: ['Unima', 'Universitas Negeri Manado'],
  unsulbar: ['Unsulbar', 'Universitas Sulawesi Barat'],
  unmus: ['Unmus', 'Universitas Musamus Merauke'],
  // Swasta: Jabodetabek dan Banten
  uph: ['UPH', 'Universitas Pelita Harapan', 'uph.edu'],
  umn: ['UMN', 'Universitas Multimedia Nusantara'],
  president: ['President University', 'President University Cikarang'],
  prasetiyamulya: ['Prasmul', 'Universitas Prasetiya Mulya'],
  sgu: ['SGU', 'Swiss German University'],
  sampoernauniversity: ['Sampoerna', 'Sampoerna University'],
  universitaspertamina: ['UPer', 'Universitas Pertamina'],
  itpln: ['IT PLN', 'Institut Teknologi PLN'],
  esaunggul: ['Esa Unggul', 'Universitas Esa Unggul'],
  budiluhur: ['Budi Luhur', 'Universitas Budi Luhur'],
  bakrie: ['Bakrie', 'Universitas Bakrie'],
  paramadina: ['Paramadina', 'Universitas Paramadina'],
  uai: ['UAI', 'Universitas Al Azhar Indonesia'],
  univpancasila: ['Pancasila', 'Universitas Pancasila'],
  moestopo: ['Moestopo', 'Universitas Prof. Dr. Moestopo'],
  uki: ['UKI', 'Universitas Kristen Indonesia'],
  ukrida: ['Ukrida', 'Universitas Kristen Krida Wacana'],
  uhamka: ['Uhamka', 'Universitas Muhammadiyah Prof. Dr. Hamka'],
  umj: ['UMJ', 'Universitas Muhammadiyah Jakarta'],
  unas: ['Unas', 'Universitas Nasional'],
  yarsi: ['Yarsi', 'Universitas Yarsi'],
  ubm: ['UBM', 'Universitas Bunda Mulia'],
  bsi: ['UBSI', 'Universitas Bina Sarana Informatika'],
  nusamandiri: ['Nusa Mandiri', 'Universitas Nusa Mandiri'],
  unindra: ['Unindra', 'Universitas Indraprasta PGRI'],
  unpam: ['Unpam', 'Universitas Pamulang'],
  borobudur: ['Borobudur', 'Universitas Borobudur'],
  unsada: ['Unsada', 'Universitas Darma Persada'],
  kwikkiangie: ['Kwik Kian Gie', 'Institut Bisnis dan Informatika Kwik Kian Gie'],
  trilogi: ['Trilogi', 'Universitas Trilogi', 'trilogi.ac.id', 'universitas-trilogi.ac.id'],
  istn: ['ISTN', 'Institut Sains dan Teknologi Nasional'],
  lspr: ['LSPR', 'LSPR Institute of Communication and Business', 'lspr.ac.id', 'lspr.edu'],
  perbanasinstitute: ['Perbanas Jakarta', 'Perbanas Institute Jakarta', 'perbanas.id'],
  jayabaya: ['Jayabaya', 'Universitas Jayabaya'],
  unkris: ['Unkris', 'Universitas Krisnadwipayana'],
  'upi-yai': ['UPI YAI', 'Universitas Persada Indonesia YAI', 'upi-yai.ac.id', 'yai.ac.id'],
  uta45jakarta: ['UTA 45', 'Universitas 17 Agustus 1945 Jakarta'],
  urindo: ['Urindo', 'Universitas Respati Indonesia'],
  usni: ['USNI', 'Universitas Satya Negara Indonesia'],
  kalbis: ['Kalbis', 'Universitas Kalbis'],
  'itb-ad': ['ITB AD', 'Institut Teknologi dan Bisnis Ahmad Dahlan Jakarta'],
  'cyber-univ': ['Cyber University', 'Cyber University Jakarta'],
  nurulfikri: ['STT NF', 'STT Terpadu Nurul Fikri'],
  upj: ['UPJ', 'Universitas Pembangunan Jaya'],
  matanauniversity: ['Matana', 'Universitas Matana'],
  jgu: ['JGU', 'Jakarta Global University'],
  ubharajaya: ['Ubhara Jaya', 'Universitas Bhayangkara Jakarta Raya'],
  unismabekasi: ['Unisma Bekasi', 'Universitas Islam 45 Bekasi'],
  unpak: ['Unpak', 'Universitas Pakuan Bogor'],
  unida: ['Unida Bogor', 'Universitas Djuanda Bogor'],
  'uika-bogor': ['UIKA', 'Universitas Ibn Khaldun Bogor'],
  tazkia: ['Tazkia', 'Universitas Islam Tazkia'],
  raharja: ['Raharja', 'Universitas Raharja', 'raharja.info', 'raharja.ac.id'],
  umt: ['UMT', 'Universitas Muhammadiyah Tangerang'],
  unis: ['UNIS', 'Universitas Islam Syekh Yusuf Tangerang'],
  unsera: ['Unsera', 'Universitas Serang Raya'],
  // Swasta: Jawa Barat
  maranatha: ['Maranatha', 'Universitas Kristen Maranatha', 'maranatha.edu'],
  itenas: ['Itenas', 'Institut Teknologi Nasional Bandung'],
  unisba: ['Unisba', 'Universitas Islam Bandung'],
  unpas: ['Unpas', 'Universitas Pasundan'],
  widyatama: ['Widyatama', 'Universitas Widyatama'],
  unjani: ['Unjani', 'Universitas Jenderal Achmad Yani'],
  uninus: ['Uninus', 'Universitas Islam Nusantara'],
  unla: ['Unla', 'Universitas Langlangbuana'],
  ulbi: ['ULBI', 'Universitas Logistik dan Bisnis Internasional'],
  umbandung: ['UM Bandung', 'Universitas Muhammadiyah Bandung'],
  unai: ['Unai', 'Universitas Advent Indonesia', 'unai.edu'],
  ithb: ['ITHB', 'Institut Teknologi Harapan Bangsa'],
  bku: ['BKU', 'Universitas Bhakti Kencana'],
  ars: ['ARS University', 'Universitas Adhirajasa Reswara Sanjaya'],
  inaba: ['Inaba', 'Universitas Indonesia Membangun'],
  usbypkp: ['USB YPKP', 'Universitas Sangga Buana YPKP'],
  unnur: ['Unnur', 'Universitas Nurtanio Bandung'],
  ikipsiliwangi: ['IKIP Siliwangi', 'IKIP Siliwangi Cimahi'],
  likmi: ['Likmi', 'Institut Teknologi dan Bisnis Likmi'],
  pasim: ['Pasim', 'Universitas Nasional Pasim'],
  ugj: ['UGJ', 'Universitas Swadaya Gunung Jati Cirebon'],
  umc: ['UMC', 'Universitas Muhammadiyah Cirebon'],
  ummi: ['Ummi', 'Universitas Muhammadiyah Sukabumi'],
  nusaputra: ['Nusa Putra', 'Universitas Nusa Putra Sukabumi'],
  uniga: ['Uniga', 'Universitas Garut'],
  unsur: ['Unsur', 'Universitas Suryakancana Cianjur'],
  unigal: ['Unigal', 'Universitas Galuh Ciamis'],
  uniku: ['Uniku', 'Universitas Kuningan'],
  unma: ['Unma', 'Universitas Majalengka'],
  umtas: ['Umtas', 'Universitas Muhammadiyah Tasikmalaya'],
  ubpkarawang: ['UBP Karawang', 'Universitas Buana Perjuangan Karawang'],
  // Swasta: Jawa Tengah
  uksw: ['UKSW', 'Universitas Kristen Satya Wacana', 'uksw.edu'],
  unisbank: ['Unisbank', 'Universitas Stikubank Semarang'],
  untagsmg: ['Untag Semarang', 'Universitas 17 Agustus 1945 Semarang'],
  unwahas: ['Unwahas', 'Universitas Wahid Hasyim Semarang'],
  unaki: ['Unaki', 'Universitas AKI Semarang'],
  ivet: ['Ivet', 'Universitas Ivet Semarang'],
  unkartur: ['Unkartur', 'Universitas Nasional Karangturi Semarang'],
  unw: ['UNW', 'Universitas Ngudi Waluyo'],
  undaris: ['Undaris', 'Universitas Darul Ulum Islamic Centre Sudirman'],
  umk: ['UMK', 'Universitas Muria Kudus'],
  umkudus: ['UM Kudus', 'Universitas Muhammadiyah Kudus'],
  unisnu: ['Unisnu', 'Universitas Islam Nahdlatul Ulama Jepara'],
  ump: ['UMP', 'Universitas Muhammadiyah Purwokerto'],
  unwiku: ['Unwiku', 'Universitas Wijayakusuma Purwokerto'],
  uhb: ['UHB', 'Universitas Harapan Bangsa Purwokerto'],
  amikompurwokerto: ['Amikom Purwokerto', 'Universitas Amikom Purwokerto'],
  peradaban: ['Peradaban', 'Universitas Peradaban Brebes'],
  umpp: ['UMPP', 'Universitas Muhammadiyah Pekajangan Pekalongan'],
  unikal: ['Unikal', 'Universitas Pekalongan'],
  upstegal: ['UPS Tegal', 'Universitas Pancasakti Tegal'],
  unimma: ['Unimma', 'Universitas Muhammadiyah Magelang'],
  umpwr: ['UMPWR', 'Universitas Muhammadiyah Purworejo'],
  unsiq: ['Unsiq', 'Universitas Sains Al Quran Wonosobo'],
  unisri: ['Unisri', 'Universitas Slamet Riyadi Surakarta'],
  setiabudi: ['USB Solo', 'Universitas Setia Budi Surakarta'],
  univetbantara: ['Univet Bantara', 'Universitas Veteran Bangun Nusantara Sukoharjo'],
  unwidha: ['Unwidha', 'Universitas Widya Dharma Klaten'],
  udb: ['UDB', 'Universitas Duta Bangsa Surakarta'],
  utp: ['UTP', 'Universitas Tunas Pembangunan Surakarta'],
  usahidsolo: ['Usahid Solo', 'Universitas Sahid Surakarta'],
  umpku: ['UM PKU', 'Universitas Muhammadiyah PKU Surakarta'],
  // Swasta: Yogyakarta
  ukdw: ['UKDW', 'Universitas Kristen Duta Wacana'],
  uty: ['UTY', 'Universitas Teknologi Yogyakarta'],
  'mercubuana-yogya': ['UMBY', 'Universitas Mercu Buana Yogyakarta'],
  unisayogya: ['Unisa Yogya', 'Universitas Aisyiyah Yogyakarta'],
  upy: ['UPY', 'Universitas PGRI Yogyakarta'],
  ustjogja: ['UST', 'Universitas Sarjanawiyata Tamansiswa'],
  janabadra: ['Janabadra', 'Universitas Janabadra'],
  widyamataram: ['UWM', 'Universitas Widya Mataram'],
  respati: ['Unriyo', 'Universitas Respati Yogyakarta'],
  akprind: ['Akprind', 'Universitas Akprind Indonesia'],
  almaata: ['Alma Ata', 'Universitas Alma Ata'],
  unjaya: ['Unjaya', 'Universitas Jenderal Achmad Yani Yogyakarta'],
  itny: ['ITNY', 'Institut Teknologi Nasional Yogyakarta'],
  'unu-jogja': ['UNU Jogja', 'Universitas Nahdlatul Ulama Yogyakarta'],
  instiperjogja: ['Instiper', 'Institut Pertanian Stiper Yogyakarta'],
  up45: ['UP45', 'Universitas Proklamasi 45'],
  stipram: ['Stipram', 'Stipram Yogyakarta'],
  // Swasta: Jawa Timur
  ciputra: ['Ciputra', 'Universitas Ciputra Surabaya'],
  'untag-sby': ['Untag Surabaya', 'Universitas 17 Agustus 1945 Surabaya'],
  ukwms: ['UKWMS', 'Universitas Katolik Widya Mandala Surabaya', 'ukwms.ac.id', 'wima.ac.id'],
  dinamika: ['Undika', 'Universitas Dinamika Surabaya'],
  unitomo: ['Unitomo', 'Universitas Dr. Soetomo'],
  uwks: ['UWKS', 'Universitas Wijaya Kusuma Surabaya'],
  hangtuah: ['Hang Tuah', 'Universitas Hang Tuah'],
  'um-surabaya': ['UM Surabaya', 'Universitas Muhammadiyah Surabaya'],
  unusa: ['Unusa', 'Universitas Nahdlatul Ulama Surabaya'],
  itats: ['ITATS', 'Institut Teknologi Adhi Tama Surabaya'],
  narotama: ['Narotama', 'Universitas Narotama'],
  ubhara: ['Ubhara Surabaya', 'Universitas Bhayangkara Surabaya'],
  unipasby: ['Unipa Surabaya', 'Universitas PGRI Adi Buana Surabaya'],
  widyakartika: ['UWIKA', 'Universitas Widya Kartika'],
  hayamwuruk: ['UHW Perbanas', 'Universitas Hayam Wuruk Perbanas Surabaya', 'hayamwuruk.ac.id', 'perbanas.ac.id'],
  unisma: ['Unisma Malang', 'Universitas Islam Malang'],
  unmer: ['Unmer Malang', 'Universitas Merdeka Malang'],
  machung: ['Ma Chung', 'Universitas Ma Chung Malang'],
  widyagama: ['Widyagama', 'Universitas Widyagama Malang'],
  widyakarya: ['Widya Karya', 'Universitas Katolik Widya Karya Malang'],
  wisnuwardhana: ['Unidha', 'Universitas Wisnuwardhana Malang'],
  unikama: ['Unikama', 'Universitas PGRI Kanjuruhan Malang'],
  unitri: ['Unitri', 'Universitas Tribhuwana Tunggadewi'],
  itn: ['ITN Malang', 'Institut Teknologi Nasional Malang'],
  asia: ['Asia Malang', 'Institut Teknologi dan Bisnis Asia Malang'],
  stiki: ['STIKI', 'STIKI Malang'],
  umsida: ['Umsida', 'Universitas Muhammadiyah Sidoarjo'],
  unusida: ['Unusida', 'Universitas Nahdlatul Ulama Sidoarjo'],
  umaha: ['Umaha', 'Universitas Maarif Hasyim Latif Sidoarjo'],
  umg: ['UMG', 'Universitas Muhammadiyah Gresik'],
  uisi: ['UISI', 'Universitas Internasional Semen Indonesia'],
  unisla: ['Unisla', 'Universitas Islam Lamongan'],
  unpkediri: ['UNP Kediri', 'Universitas Nusantara PGRI Kediri'],
  'uniska-kediri': ['Uniska Kediri', 'Universitas Islam Kadiri'],
  'unik-kediri': ['Unik', 'Universitas Kadiri'],
  unublitar: ['UNU Blitar', 'Universitas Nahdlatul Ulama Blitar'],
  umpo: ['Umpo', 'Universitas Muhammadiyah Ponorogo'],
  gontor: ['Unida Gontor', 'Universitas Darussalam Gontor'],
  unmuhjember: ['Unmuh Jember', 'Universitas Muhammadiyah Jember'],
  uij: ['UIJ', 'Universitas Islam Jember'],
  unipma: ['Unipma', 'Universitas PGRI Madiun'],
  'unmer-madiun': ['Unmer Madiun', 'Universitas Merdeka Madiun'],
  yudharta: ['Yudharta', 'Universitas Yudharta Pasuruan'],
  unirow: ['Unirow', 'Universitas PGRI Ronggolawe Tuban'],
  unipdu: ['Unipdu', 'Universitas Pesantren Tinggi Darul Ulum Jombang'],
  unwaha: ['Unwaha', 'Universitas KH. A. Wahab Hasbullah Jombang'],
  wiraraja: ['Wiraraja', 'Universitas Wiraraja Sumenep'],
  unira: ['Unira', 'Universitas Madura Pamekasan'],
  'untag-banyuwangi': ['Untag Banyuwangi', 'Universitas 17 Agustus 1945 Banyuwangi'],
  // Swasta: Bali dan Nusa Tenggara
  warmadewa: ['Warmadewa', 'Universitas Warmadewa'],
  undiknas: ['Undiknas', 'Universitas Pendidikan Nasional Denpasar'],
  unmas: ['Unmas', 'Universitas Mahasaraswati Denpasar'],
  undwi: ['Undwi', 'Universitas Dwijendra'],
  'stikom-bali': ['STIKOM Bali', 'ITB STIKOM Bali'],
  primakara: ['Primakara', 'Primakara University'],
  unhi: ['Unhi', 'Universitas Hindu Indonesia'],
  instiki: ['Instiki', 'Institut Bisnis dan Teknologi Indonesia Denpasar'],
  mahadewa: ['UPMI Bali', 'Universitas PGRI Mahadewa Indonesia'],
  unr: ['UNR', 'Universitas Ngurah Rai'],
  ummat: ['Ummat', 'Universitas Muhammadiyah Mataram'],
  universitasbumigora: ['Bumigora', 'Universitas Bumigora Mataram'],
  undikma: ['Undikma', 'Universitas Pendidikan Mandalika'],
  hamzanwadi: ['Hamzanwadi', 'Universitas Hamzanwadi Lombok Timur'],
  unwira: ['Unwira', 'Universitas Katolik Widya Mandira Kupang'],
  unkriswina: ['Unkriswina', 'Universitas Kristen Wira Wacana Sumba'],
  unmuhkupang: ['UM Kupang', 'Universitas Muhammadiyah Kupang'],
  // Swasta: Sumatera
  umsu: ['UMSU', 'Universitas Muhammadiyah Sumatera Utara'],
  mikroskil: ['Mikroskil', 'Universitas Mikroskil Medan'],
  uma: ['UMA', 'Universitas Medan Area'],
  uhn: ['Nommensen', 'Universitas HKBP Nommensen Medan'],
  unprimdn: ['Unpri', 'Universitas Prima Indonesia Medan'],
  uisu: ['UISU', 'Universitas Islam Sumatera Utara'],
  pancabudi: ['Unpab', 'Universitas Pembangunan Panca Budi Medan'],
  umnaw: ['UMN Al Washliyah', 'Universitas Muslim Nusantara Al Washliyah Medan'],
  unhar: ['Unhar', 'Universitas Harapan Medan'],
  'potensi-utama': ['Potensi Utama', 'Universitas Potensi Utama Medan'],
  satyaterrabhinneka: ['Satya Terra Bhinneka', 'Universitas Satya Terra Bhinneka Medan'],
  uda: ['UDA', 'Universitas Darma Agung Medan'],
  methodist: ['UMI Medan', 'Universitas Methodist Indonesia Medan'],
  usi: ['USI', 'Universitas Simalungun'],
  unmuha: ['Unmuha', 'Universitas Muhammadiyah Aceh'],
  serambimekkah: ['Serambi Mekkah', 'Universitas Serambi Mekkah Banda Aceh'],
  abulyatama: ['Abulyatama', 'Universitas Abulyatama Aceh'],
  uui: ['UUI', 'Universitas Ubudiyah Indonesia Banda Aceh'],
  umuslim: ['Umuslim', 'Universitas Almuslim Bireuen'],
  bunghatta: ['Bung Hatta', 'Universitas Bung Hatta Padang'],
  upiyptk: ['UPI YPTK', 'Universitas Putra Indonesia YPTK Padang'],
  umsb: ['UM Sumbar', 'Universitas Muhammadiyah Sumatera Barat'],
  uir: ['UIR', 'Universitas Islam Riau'],
  unilak: ['Unilak', 'Universitas Lancang Kuning Pekanbaru'],
  umri: ['Umri', 'Universitas Muhammadiyah Riau'],
  upbatam: ['UPB Batam', 'Universitas Putera Batam', 'upbatam.ac.id', 'puterabatam.ac.id'],
  uib: ['UIB', 'Universitas Internasional Batam'],
  uvers: ['Uvers', 'Universitas Universal Batam'],
  univbatam: ['Uniba Batam', 'Universitas Batam'],
  unbari: ['Unbari', 'Universitas Batanghari Jambi'],
  unama: ['Unama', 'Universitas Dinamika Bangsa Jambi'],
  binadarma: ['Bina Darma', 'Universitas Bina Darma Palembang'],
  'um-palembang': ['UM Palembang', 'Universitas Muhammadiyah Palembang'],
  mdp: ['MDP', 'Universitas Multi Data Palembang'],
  uigm: ['UIGM', 'Universitas Indo Global Mandiri Palembang'],
  'univ-tridinanti': ['Tridinanti', 'Universitas Tridinanti Palembang'],
  ukmc: ['UKMC', 'Universitas Katolik Musi Charitas Palembang'],
  umb: ['UM Bengkulu', 'Universitas Muhammadiyah Bengkulu'],
  unived: ['Unived', 'Universitas Dehasen Bengkulu'],
  teknokrat: ['Teknokrat', 'Universitas Teknokrat Indonesia Lampung'],
  darmajaya: ['Darmajaya', 'IIB Darmajaya Lampung'],
  ubl: ['UBL', 'Universitas Bandar Lampung'],
  malahayati: ['Malahayati', 'Universitas Malahayati Lampung'],
  uml: ['UM Lampung', 'Universitas Muhammadiyah Lampung'],
  ummetro: ['UM Metro', 'Universitas Muhammadiyah Metro Lampung'],
  // Swasta: Kalimantan
  umkt: ['UMKT', 'Universitas Muhammadiyah Kalimantan Timur'],
  'untag-smd': ['Untag Samarinda', 'Universitas 17 Agustus 1945 Samarinda'],
  wicida: ['Wicida', 'STMIK Widya Cipta Dharma Samarinda'],
  universitasmulia: ['Mulia', 'Universitas Mulia Balikpapan'],
  'uniba-bpn': ['Uniba Balikpapan', 'Universitas Balikpapan'],
  unikarta: ['Unikarta', 'Universitas Kutai Kartanegara'],
  'uniska-bjm': ['Uniska Banjarmasin', 'Universitas Islam Kalimantan MAB'],
  umbjm: ['UM Banjarmasin', 'Universitas Muhammadiyah Banjarmasin'],
  umpr: ['UMPR', 'Universitas Muhammadiyah Palangkaraya'],
  unmuhpnk: ['UM Pontianak', 'Universitas Muhammadiyah Pontianak'],
  widyadharma: ['Widya Dharma', 'Universitas Widya Dharma Pontianak'],
  upb: ['UPB Pontianak', 'Universitas Panca Bhakti Pontianak'],
  // Swasta: Sulawesi, Maluku, Papua
  umi: ['UMI', 'Universitas Muslim Indonesia Makassar'],
  unismuh: ['Unismuh', 'Universitas Muhammadiyah Makassar'],
  universitasbosowa: ['Unibos', 'Universitas Bosowa Makassar', 'universitasbosowa.ac.id', 'unibos.ac.id'],
  ukipaulus: ['UKI Paulus', 'Universitas Kristen Indonesia Paulus Makassar'],
  uajm: ['UAJM', 'Universitas Atma Jaya Makassar'],
  unifa: ['Unifa', 'Universitas Fajar Makassar'],
  unimerz: ['Unimerz', 'Universitas Megarezky Makassar'],
  undipa: ['Undipa', 'Universitas Dipa Makassar'],
  ukitoraja: ['UKI Toraja', 'Universitas Kristen Indonesia Toraja'],
  umpalopo: ['UM Palopo', 'Universitas Muhammadiyah Palopo'],
  umpar: ['Umpar', 'Universitas Muhammadiyah Parepare'],
  unikadelasalle: ['De La Salle', 'Universitas Katolik De La Salle Manado'],
  unklab: ['Unklab', 'Universitas Klabat'],
  umkendari: ['UM Kendari', 'Universitas Muhammadiyah Kendari'],
  umbuton: ['UM Buton', 'Universitas Muhammadiyah Buton'],
  unidayan: ['Unidayan', 'Universitas Dayanu Ikhsanuddin Baubau'],
  unisapalu: ['Alkhairaat', 'Universitas Alkhairaat Palu'],
  unismuhpalu: ['Unismuh Palu', 'Universitas Muhammadiyah Palu'],
  umgo: ['UM Gorontalo', 'Universitas Muhammadiyah Gorontalo'],
  unisan: ['Unisan', 'Universitas Ichsan Gorontalo'],
  ukim: ['UKIM', 'Universitas Kristen Indonesia Maluku'],
  ummu: ['UMMU', 'Universitas Muhammadiyah Maluku Utara'],
  unimudasorong: ['Unimuda', 'Universitas Pendidikan Muhammadiyah Sorong'],
  'um-sorong': ['UM Sorong', 'Universitas Muhammadiyah Sorong'],
  uniyap: ['Uniyap', 'Universitas Yapis Papua'],
  ustj: ['USTJ', 'Universitas Sains dan Teknologi Jayapura'],
};

// Kampus yang emailnya tidak memakai Google (dicek Desember 2026). Hanya untuk menampilkan petunjuk saat masuk.
export const BUKAN_GOOGLE = new Set(`atmajaya binus itpln itb its machung maranatha mikroskil peradaban prasetiyamulya stikom-bali
  telkomuniversity uai uajm uajy uib uki ummetro um-palembang ump umy unand unas unisri unj untag-smd
  upbatam universitaspertamina uph upi-yai upj usd ut itb-ad ivet lspr pasim sampoernauniversity ui
  uij ukim uml umsb methodist ummu umnaw undwi unhar unikal unimudasorong unindra unirow unisan
  univetbantara uniyap unjaya unla unublitar unwidha ustj widyamataram`.split(/\s+/));

// Domain lama atau domain fakultas, dan kampus pemiliknya. Contoh: nama@unsyiah.ac.id -> usk
const NAMA_LAIN = `
  brawijaya=ub dipanegara=undipa fastikom-unsiq=unsiq fisip-untirta=untirta ft-umt=umt ftumj=umj
  pmbs=prasetiyamulya pmsbe=prasetiyamulya poltek-malang=polinema sarjanawiyata=ustjogja sbm-itb=itb
  stmikbumigora=universitasbumigora uc=ciputra uinsby=uinsa umku=umkudus ummgl=unimma unhalu=uho
  unistangerang=unis unlam=ulm unmermadiun=unmer-madiun unswagati=ugj unswagati-crb=ugj unsyiah=usk untag=untag-
  sby wijayakusumasby=uwks`.trim().split(/\s+/).map((baris) => baris.split('='));

const bentuk = (kunci, [singkat, lengkap, domain = kunci + '.ac.id']) => ({ kunci, singkat, lengkap, domain });

export const daftarKampus = Object.entries(KAMPUS)
  .map(([kunci, isi]) => bentuk(kunci, isi))
  .sort((a, b) => a.singkat.localeCompare(b.singkat, 'id'));

// Semua domain email yang dikenal, misalnya 'uph.edu' -> 'uph'
const DOMAIN = new Map(Object.entries(KAMPUS).flatMap(([kunci, [, , ...domain]]) =>
  (domain.length ? domain : [kunci + '.ac.id']).map((d) => [d, kunci])));
for (const [label, kunci] of NAMA_LAIN) DOMAIN.set(label + '.ac.id', kunci);

// ---------- Daftar lengkap ----------
// Dipasang terpisah, karena besar: server langsung, browser baru saat jendela masuk dibuka.
// Sebagian besar kampus kecil belum diketahui domain emailnya. Kuncinya memakai nama: 'nama:STIE Contoh'.
let lengkap = []; // semua kampus tambahan
const tambahan = new Map(); // kunci atau domain -> kampus tambahan

export function pasangLengkap({ ADA, LAMA }) {
  if (lengkap.length) return;
  for (const [teks, lama] of [[ADA, false], [LAMA, true]]) {
    for (const baris of teks.trim().split('\n')) {
      const [nama, singkat = '', label = ''] = baris.split('|');
      const semuaLabel = label ? label.split(',') : [];
      const domain = semuaLabel.length ? semuaLabel[0] + '.ac.id' : null;
      const kampus = { kunci: semuaLabel[0] ?? 'nama:' + nama, singkat, lengkap: nama, domain, lama };
      lengkap.push(kampus);
      tambahan.set(kampus.kunci, kampus);
      for (const l of semuaLabel) tambahan.set(l + '.ac.id', kampus);
    }
  }
}

// Identitas bawaan untuk pengunjung yang langsung mulai tanpa verifikasi email kampus.
export const KAMPUS_TAMU = { kunci: 'tamu', singkat: 'Tamu', lengkap: 'Belum terverifikasi', domain: null };

// Kampus tanpa domain yang diketahui tidak pernah dianggap berbeda dengan emailnya. Emailnya yang menentukan.
export const tanpaDomain = (kunci) => String(kunci).startsWith('nama:');

// Kampus yang dilihat teman ngobrol. Emailnya sudah dipastikan, jadi selalu diutamakan.
// Kalau domainnya belum kita kenal, nama dari pilihan orangnya dipakai sebagai keterangan, di samping domain aslinya.
export function kampusTampil(email, pilihan) {
  const kampus = kampusDariEmail(email);
  if (!kampus || !tanpaDomain(pilihan) || kampus.lengkap !== kampus.domain) return kampus;
  const nama = tambahan.get(pilihan)?.lengkap;
  return nama ? { ...kampus, lengkap: `${nama} (${kampus.domain})` } : kampus;
}

// Mengembalikan { kunci, singkat, lengkap, domain }, atau null kalau bukan email kampus.
// Kampus .ac.id yang belum ada di daftar tetap boleh masuk, namanya diambil dari email.
export function kampusDariEmail(email) {
  const cocok = String(email).trim().toLowerCase().match(/^[^@\s]+@((?:[a-z0-9-]+\.)+[a-z]+)$/);
  if (!cocok) return null;
  const bagian = cocok[1].split('.');
  for (let i = 0; i < bagian.length - 1; i++) {
    const kunci = DOMAIN.get(bagian.slice(i).join('.'));
    if (kunci) return bentuk(kunci, KAMPUS[kunci]);
    const lain = tambahan.get(bagian.slice(i).join('.'));
    if (lain) return { kunci: lain.kunci, singkat: lain.singkat || lain.kunci.toUpperCase(), lengkap: lain.lengkap, domain: lain.domain };
  }
  const lain = cocok[1].match(/([a-z0-9-]{1,40})\.ac\.id$/)?.[1];
  return lain ? bentuk(lain, [lain.toUpperCase(), lain + '.ac.id']) : null;
}

// Mencari kampus untuk dropdown. "negeri sem" menemukan UNNES dan Polines, "stikes hang tuah" menemukan
// Sekolah Tinggi Ilmu Kesehatan Hang Tuah. Tanpa tulisan: hanya kampus yang paling sering dicari.
const SEBUTAN = [
  ['sekolah tinggi ilmu kesehatan', 'stikes'], ['sekolah tinggi ilmu ekonomi', 'stie'], ['sekolah tinggi agama islam', 'stai'],
  ['sekolah tinggi keguruan dan ilmu pendidikan', 'stkip'], ['sekolah tinggi manajemen informatika', 'stmik'],
  ['sekolah tinggi teknologi', 'stt'], ['sekolah tinggi teologi', 'stt'], ['sekolah tinggi ilmu hukum', 'stih'],
  ['sekolah tinggi ilmu administrasi', 'stia'], ['sekolah tinggi ilmu tarbiyah', 'stit'], ['sekolah tinggi ilmu farmasi', 'stifar'],
  ['sekolah tinggi pariwisata', 'stp'], ['sekolah tinggi ilmu sosial dan ilmu politik', 'stisip'],
  ['universitas islam negeri', 'uin'], ['institut agama islam', 'iai iain'], ['institut seni indonesia', 'isi'],
  ['politeknik kesehatan', 'poltekkes'], ['politeknik', 'poltek'], ['universitas', 'univ'], ['nahdlatul ulama', 'nu'],
  ['akademi kebidanan', 'akbid'], ['akademi keperawatan', 'akper'], ['akademi farmasi', 'akfar'],
  ['akademi manajemen informatika', 'amik'], ['stikes', 'sekolah tinggi ilmu kesehatan'], ['stie', 'sekolah tinggi ilmu ekonomi'],
];
const isiCari = new Map(); // kampus -> tulisan yang dicari, dibuat sekali
function isiDari(k) {
  if (!isiCari.has(k)) {
    const nama = k.lengkap.toLowerCase();
    const lain = SEBUTAN.filter(([panjang]) => nama.includes(panjang)).map(([, pendek]) => pendek).join(' ');
    const inisial = nama.split(/[^a-z0-9]+/).filter((w) => w && w !== 'dan').map((w) => w[0]).join(''); // supaya "ipdn" ketemu
    isiCari.set(k, `${k.singkat} ${nama} ${tanpaDomain(k.kunci) ? '' : k.kunci} ${inisial} ${lain}`.toLowerCase().replace(/['.]/g, ''));
  }
  return isiCari.get(k);
}

export function cariKampus(tulisan, paling = 60) {
  const kata = tulisan.toLowerCase().replace(/['.]/g, '').split(/\s+/).filter(Boolean);
  if (!kata.length) return daftarKampus;
  // Urutan: singkatan atau namanya persis, kampus populer, kampus yang masih ada, lalu nama lama.
  const nilai = (k, i) => ([k.singkat, k.lengkap].some((nama) => nama.toLowerCase() === kata.join(' ')) ? 0 : 10) + (i < daftarKampus.length ? 0 : k.lama ? 4 : 2)
    + ((k.singkat + ' ' + k.lengkap).toLowerCase().split(/[\s-]+/).some((w) => w.startsWith(kata[0])) ? 0 : 1);
  return [...daftarKampus, ...lengkap]
    .map((k, i) => [k, i])
    .filter(([k]) => { const isi = isiDari(k); return kata.every((w) => isi.includes(w)); })
    .map(([k, i]) => [k, nilai(k, i)])
    .sort((a, b) => a[1] - b[1])
    .slice(0, paling)
    .map(([k]) => k);
}
