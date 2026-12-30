# Klop

Anonymous 1-on-1 chat between students at Indonesian campuses, by video,
with a chat section under the cameras. The app is the first screen. New visitors turn on their camera with one tap; after that it opens by itself (only they see it).
Pressing Mulai asks them to log in.
People only see each other's face and campus, never a name or email.

## Run it on your laptop
You need Node.js 22.19 or newer (check with `node -v`).

    npm install
    npm run dev

Open http://localhost:5173 in a normal window and again in an incognito window.
Log in with two different emails ending in `.ac.id`. The test code is in the `.env` file.

## Put it online
1. Copy `.env.example` to `.env` if you don't have one, and set your own `TEST_CODE`.
2. `npx cf auth login` (free Cloudflare account)
3. `npm run deploy`

It prints a link. Share the link and the code only with people you know.

## Automatic deploys
Every push or merge to `main` on GitHub goes live by itself. Cloudflare builds it and runs `npx cf deploy`. If the build fails,
the live site stays on the old version. Pushes to other branches, and changes to `.md` files only, do not deploy.

- See each deploy, its log, or turn this off: dash.cloudflare.com, Workers & Pages, klop, Settings, Builds.
- Undo a bad deploy: the Deployments tab of the same Worker, then roll back.
- The keys in `.env` are not on GitHub. Cloudflare keeps the ones already live. After changing `.env`, run `npm run deploy`
  once from an up-to-date `main`.

## Your own domain (klop.cloud)
The domain is set in `cloudflare.config.ts` under `domains`. Do these in order:

1. In dash.cloudflare.com choose Onboard a domain, enter `klop.cloud`, and put the two nameservers it gives you at the place where you
   bought the domain. Turn DNSSEC off there first. Wait until the domain says Active.
2. In the domain's SSL/TLS settings turn on Always Use HTTPS. The camera and Google login only work on https.
3. Add `https://klop.cloud` to the Google client (see "Real email check with Google").
4. `npm run deploy`, then open https://klop.cloud and log in.
5. If the bot check is on, add `klop.cloud` to the Turnstile widget's hostnames.
6. To send codes from `masuk@klop.cloud`, verify the domain in Resend first. Only then change `EMAIL_PENGIRIM` and deploy again.

The old workers.dev address keeps working. To turn it off, set `workersDev: false`.

## Turn on video online
Video works right away on localhost. Online people can only chat by text until you add a relay,
because a direct video call would show each person's IP address to the other.

1. `npx cf realtime turn keys create --name klop`
2. Copy `uid` into `TURN_KEY_ID` and `secret` into `TURN_KEY_API_TOKEN` in `.env`. Never share these two.
3. `npm run deploy`

## Real email check with Google (free)
Without this, people only type an email, so anyone can type a fake one.

1. Open https://console.cloud.google.com/auth/clients and create a project called Klop.
2. Fill in the app name and your email, and choose External.
3. Create client, type Web application. Under Authorized JavaScript origins add:
   `http://localhost`, `http://localhost:5173`, `https://klop.cloud` and your `https://klop.yourname.workers.dev` address.
4. Copy the Client ID into `.env`: `GOOGLE_CLIENT_ID=....apps.googleusercontent.com`. You don't need the client secret.
5. On the Audience page press Publish app, then `npm run deploy`.

## Email codes with Resend (for campuses without Google)
1. Sign up at https://resend.com and add a domain you own under Domains. Copy its DNS records to where your domain is managed.
2. Create an API key with Sending access.
3. Fill in `.env`: `RESEND_API_KEY=re_...` and `EMAIL_PENGIRIM=masuk@your-domain`, then `npm run deploy`.

The free plan sends 100 emails a day. A verified login is remembered on that device for 30 days, so people rarely need a new code.

## Opening Klop without a test code
Set `TEST_CODE=tanpa-kode`. It only works while Google login or email codes are on.

## Bot check (Cloudflare Turnstile, free)

Runs once per visit, before the first search. Most people pass without pressing anything. It is skipped on localhost.

1. In dash.cloudflare.com open Turnstile, then Add widget. Name: Klop. Hostname: your live address, without https://. Mode: Managed.
2. Fill in `.env`: `TURNSTILE_SITE_KEY=...` and `TURNSTILE_SECRET=...`. Never share the secret.
3. `npm run deploy`. When you move to another domain, add it to the widget's hostnames too.

To turn it off, set both to `belum` and deploy again.

## Admin page
1. Add a line to `.env`: `ADMIN_CODE=` followed by your own long password (12 characters or more).
2. `npm run deploy`
3. Open your site with `/admin` at the end and type that code. Share it only with people who moderate.

After a report, those two people are never matched again while the report is stored, even if you dismiss it. To let them meet again, press
"Batalkan laporan" on that report, under "Perlu ditinjau" (open the details) or "Sudah ditinjau". It does not lift a ban you set yourself.

To erase someone's data when they ask, use the last box on that page. Old reports are deleted automatically after 180 days.

Someone reported by 3 different people within 7 days is suspended for 3 days automatically, until you review it.
Change these numbers at the top of `worker/index.js`.

## Files
- `worker/index.js`: the server. Matching, chat, reports and bans.
- `worker/google.js`: checks that a Google login is genuine.
- `worker/resend.js`: sends the login codes.
- `worker/turnstile.js`: asks Cloudflare whether the visitor is a bot.
- `src/app.js`: what the buttons do in the browser.
- `src/video.js`: camera, microphone and the video connection.
  Quality levels are in `TINGKAT` at the top: laptops 1080p, phones 720p, weak devices 480p.
  Lower `kbps` there to save data and relay cost, at some loss of sharpness.
  A device that struggles during a call is moved down one level by itself.
- `src/gerak.js`: the animations. They only move, scale or fade things, so they stay smooth on cheap phones.
- `public/klop-180.png`: the icon when someone adds Klop to their phone's home screen.
- `src/inter.woff2`: the Inter font (SIL Open Font License 1.1).
- `src/periksa.js`, `src/periksa-worker.js`: blurs a partner's video until it is checked, and stops the chat
  if sexual content is found. Change `BATAS` to make it stricter or looser.
- `public/model/`: the detection model, NSFWJS MobileNetV2Mid (MIT licence, Infinite Red).
- `aturan.html`, `src/aturan.css`: the rules and privacy page (`/aturan`). It repeats some settings from `worker/index.js`
  (contact email, 180 days, 3 reports), so change both together. After a change, update the date there and `ATURAN` in
  `src/app.js`, so everyone agrees to the new rules.
- `admin.html`, `src/admin.js`, `src/admin.css`: the admin page.
- `public/klop.svg`: the logo.
- `src/style.css`, `index.html`: how it looks. Colours and corner size are at the top of `style.css`.
- `shared/kampus.js`: the most searched campuses. Add a campus with one line.
- `shared/kampus-lengkap.js`: every other campus, about 6,000 names from PDDikti (copies from 2024 and July 2026), including old names.
  Most have no known email domain yet, so people pick the name and their `.ac.id` email still decides. If you learn a campus's
  domain, add it to `kampus.js`. The browser downloads this file only when the login window opens.
- `src/pertanyaan.js`: the opening questions both people see.
- `src/pilih-kampus.js`: the searchable campus dropdown.
- `src/logo.js`: campus logos. They come from each campus website's icon. To use a better one,
  save it as `public/logo/<key>.png`, for example `public/logo/unhas.png`.

## When a connection drops
Losing signal does not end a chat. The server keeps it for 20 seconds (`TAHAN` in `worker/index.js`) while the browser reconnects by
itself. Two people who just parted are not matched again for 30 seconds (`JEDA_ULANG`). If the video stops or never appears,
both browsers rebuild it, at most 4 times. Leaving a chat always asks first (`dialog-pergi` in `index.html`).

## Before opening it to everyone
Turn on Google login or email codes, set your own `ADMIN_CODE`, and check that the rules page (`/aturan`) matches how you run Klop.
