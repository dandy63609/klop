import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./worker/index.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "klop",
    compatibilityDate: "2026-12-01",
    entrypoint,
    assets: { runWorkerFirst: ["/ws", "/api/*"] },
    // Alamat utama. Domainnya harus sudah "Active" di dash.cloudflare.com sebelum deploy.
    domains: ["klop.cloud"],
    // Alamat lama (workers.dev) tetap menyala. Tanpa baris ini, alamat itu mati begitu "domains" diisi.
    workersDev: true,
    env: {
      TEST_CODE: bindings.secret(),
      ADMIN_CODE: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      EMAIL_PENGIRIM: bindings.secret(),
      TURNSTILE_SITE_KEY: bindings.secret(),
      TURNSTILE_SECRET: bindings.secret(),
      TURN_KEY_ID: bindings.secret(),
      TURN_KEY_API_TOKEN: bindings.secret(),
    },
    exports: { Lobi: exports.durableObject({ storage: "sqlite" }) },
  },
});
