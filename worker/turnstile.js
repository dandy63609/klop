// BUKAN BOT (Cloudflare Turnstile)
// Browser mendapat token sekali pakai dari Cloudflare. Di sini token itu ditanyakan kembali ke Cloudflare,
// karena apa pun yang dikatakan browser sendiri bisa dipalsukan.

const terisi = (nilai) => Boolean(nilai) && nilai !== 'belum';
export const adaTurnstile = (env) => terisi(env.TURNSTILE_SITE_KEY) && terisi(env.TURNSTILE_SECRET);

export async function pastikanManusia(env, token, situs) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const jawab = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token }),
      signal: AbortSignal.timeout(10000),
    });
    const hasil = await jawab.json();
    // Token harus berasal dari halaman ini dan dibuat untuk tombol Mulai, bukan dari situs lain.
    if (hasil.success === true && hasil.action === 'cari' && hasil.hostname === situs) return true;
    console.warn('Turnstile menolak', hasil['error-codes'], hasil.action, hasil.hostname);
  } catch (galat) {
    console.error('Turnstile tidak bisa dihubungi', galat);
  }
  return false;
}
