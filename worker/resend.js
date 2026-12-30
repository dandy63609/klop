// KIRIM KODE MASUK LEWAT EMAIL (Resend)
// Mengembalikan '' kalau terkirim, atau penjelasan kalau gagal.
export async function kirimKode(env, email, kode) {
  let jawab;
  try {
    jawab = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Klop <${env.EMAIL_PENGIRIM}>`,
        to: [email],
        subject: `${kode} adalah kode masuk Klop`,
        text: `Kode masuk Klop: ${kode}\n\nBerlaku 10 menit. Jangan berikan kode ini ke siapa pun.\nTidak merasa meminta kode? Abaikan saja email ini.`,
        html: `<div style="font-family:Arial,sans-serif;font-size:16px;color:#1c1b17"><p>Kode masuk Klop:</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${kode}</p><p>Berlaku 10 menit. Jangan berikan kode ini ke siapa pun.</p><p style="color:#6b675c">Tidak merasa meminta kode? Abaikan saja email ini.</p></div>`,
      }),
    });
  } catch { return 'Layanan email tidak bisa dihubungi. Coba lagi sebentar.'; }
  if (jawab.ok) return '';

  const galat = await jawab.json().catch(() => ({}));
  console.error('Resend menolak:', jawab.status, galat.name, galat.message);
  if (/quota/.test(galat.name ?? '')) return 'Jatah kode email hari ini habis. Pakai Google, atau coba lagi besok.';
  if (jawab.status === 429) return 'Sedang ramai. Coba lagi sebentar.';
  return 'Kode gagal dikirim. Periksa emailmu, lalu coba lagi.';
}
