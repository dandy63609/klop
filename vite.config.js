import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig({
  plugins: [cloudflare()],
  worker: { format: 'es' },
  optimizeDeps: { include: ['tfjs-core', 'tfjs-converter', 'tfjs-backend-cpu', 'tfjs-backend-webgl'].map((n) => '@tensorflow/' + n) },
  // Empat halaman: Klop, /tentang, /aturan dan /admin
  environments: { client: { build: { rolldownOptions: { input: ['index.html', 'tentang.html', 'aturan.html', 'admin.html'] } } } },
});
