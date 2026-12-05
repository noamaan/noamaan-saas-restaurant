# RasoiCloud WhatsApp Worker (Baileys) — Connect Your Number in 5 Minutes

Baileys (`@whiskeysockets/baileys`, MIT) connects to WhatsApp as a **linked device** —
like WhatsApp Web. RasoiCloud (on Vercel) cannot hold that connection, so this small
worker runs 24×7 somewhere with a persistent Node process and RasoiCloud calls it over HTTP.

**One worker = one WhatsApp number = one restaurant.** Run one worker per tenant/number.

## Step 1 — Install (your PC or a server with Node.js 18+)
```bash
git clone https://github.com/noamaan/noamaan-saas-restaurant.git
cd noamaan-saas-restaurant/whatsapp-worker
npm install
cp .env.example .env
```
Edit `.env`:
```
PORT=3001
WORKER_SECRET=any-long-random-secret
TENANT_NAME=Spice Route Kitchen
```

## Step 2 — Start & scan the QR (pairing, one time)
```bash
npm start
```
A QR code appears in the terminal. On the phone that owns the WhatsApp number:
**WhatsApp → ⋮ (or Settings) → Linked devices → Link a device → scan the QR.**
(Or open `http://localhost:3001/qr` in a browser and scan that.)
You'll see: `✅ WhatsApp connected for "..." as 91XXXXXXXXXX`
The session is saved in `auth_info_baileys/` — **keep this folder safe and backed up**;
as long as it exists, the worker reconnects automatically after restarts.

## Step 3 — Test sending
```bash
curl -X POST http://localhost:3001/send -H "Content-Type: application/json" \
  -H "x-worker-secret: YOUR_SECRET" \
  -d '{"to":"9820012345","text":"Namaste! Test from RasoiCloud 🙏"}'
```
Check health anytime: `curl http://localhost:3001/health`

## Step 4 — Connect RasoiCloud to the worker
In **Vercel** (Project → Settings → Environment Variables) — or `.env.local` for local dev:
```
WHATSAPP_PROVIDER=baileys
WHATSAPP_WORKER_URL=https://your-worker-public-url
WHATSAPP_WORKER_SECRET=same-secret-as-worker-.env
```
> ⚠️ The live Vercel app can only reach a **public HTTPS** worker URL.
> - **Quick test:** run `ngrok http 3001` on your PC and use the https URL it gives you.
> - **Permanent:** deploy this folder to Railway / Render / Fly.io / a VPS (see below).

Then redeploy RasoiCloud (or it picks up env on next deploy). Open
**Dashboard → Customers & CRM** — the status card should show
*“Baileys connected ✓ 91…”* and **Send WhatsApp** now sends automatically
from your number (no more manual wa.me tap).

## Step 5 — Keep it running 24×7 (production)
- **Railway/Render/Fly.io:** New service → deploy this folder, set env vars from Step 1,
  and attach a **persistent volume** mounted at the worker folder (so `auth_info_baileys/`
  survives restarts — otherwise you must re-scan after every redeploy).
- **VPS (PM2):**
  ```bash
  npm i -g pm2 && pm2 start index.js --name rasoicloud-wa && pm2 save && pm2 startup
  ```
  Put it behind HTTPS (Caddy/Nginx/Cloudflare Tunnel) and use that URL in Vercel.
- The worker auto-reconnects on drops. If WhatsApp logs the device out
  (“Logged out” in console): stop worker → delete `auth_info_baileys/` → start → scan again.

## Safety & limits (important)
- Baileys is **unofficial** — use a dedicated business number, send only to customers who
  opted in (your billing/loyalty customers), and avoid bulk/spam blasts: WhatsApp can
  restrict or ban numbers that spam. Warm up new numbers gradually.
- Never expose `/send` publicly without `WORKER_SECRET` set.
- For very large scale / official approval, migrate to the **Meta WhatsApp Cloud API**
  (`WHATSAPP_PROVIDER=cloudapi` in RasoiCloud — same code path, no worker needed).

## API
| Endpoint | Description |
|---|---|
| `GET /health` / `GET /status` | `{ connected, number, tenant }` |
| `GET /qr` | Pairing QR page (only needed before first connect) |
| `POST /send` `{to, text}` + header `x-worker-secret` | Send a WhatsApp text message |
