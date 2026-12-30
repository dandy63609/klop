import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig({
  plugins: [cloudflare()],
  worker: { format: 'es' },
  optimizeDeps: { include: ['tfjs-core', 'tfjs-converter', 'tfjs-backend-cpu', 'tfjs-backend-webgl'].map((n) => '@tensorflow/' + n) },
  // Tiga halaman: Klop, /aturan dan /admin
  environments: { client: { build: { rolldownOptions: { input: ['index.html', 'aturan.html', 'admin.html'] } } } },
});
