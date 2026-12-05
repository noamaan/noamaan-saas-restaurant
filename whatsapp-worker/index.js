/**
 * RasoiCloud WhatsApp Worker (Baileys)
 * -------------------------------------
 * ONE worker process = ONE WhatsApp number (one restaurant).
 * Run it 24x7 on your PC / VPS / Railway / Render / Fly.io — NOT on Vercel
 * serverless (WhatsApp needs a persistent connection).
 *
 * Flow: start worker -> QR appears in terminal (or at GET /qr) ->
 *       phone: WhatsApp > Linked devices > Link a device > scan QR ->
 *       worker stays connected and RasoiCloud sends via POST /send.
 */
require('dotenv').config();
const express = require('express');
const pino = require('pino');
const QRCode = require('qrcode');
const qrcodeTerminal = require('qrcode-terminal');
const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');

const PORT = process.env.PORT || 3001;
const SECRET = process.env.WORKER_SECRET || '';
const AUTH_DIR = process.env.AUTH_DIR || './auth_info_baileys';
const TENANT_NAME = process.env.TENANT_NAME || 'My Restaurant';

let sock = null;
let connected = false;
let myNumber = '';
let currentQr = null;
let starting = false;

async function startWhatsApp() {
  if (starting) return;
  starting = true;
  try {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        currentQr = qr;
        console.log('\n📱 Scan this QR with WhatsApp > Linked devices > Link a device:\n');
        qrcodeTerminal.generate(qr, { small: true });
        console.log(`   ...or open http://localhost:${PORT}/qr in your browser\n`);
      }
      if (connection === 'open') {
        connected = true; currentQr = null;
        myNumber = (sock.user && sock.user.id) || '';
        console.log(`✅ WhatsApp connected for "${TENANT_NAME}" as ${myNumber.split(':')[0]}`);
      }
      if (connection === 'close') {
        connected = false;
        const statusCode = lastDisconnect && lastDisconnect.error && lastDisconnect.error.output && lastDisconnect.error.output.statusCode;
        if (statusCode === DisconnectReason.loggedOut) {
          console.log('⚠️  Logged out. To re-pair: stop worker, delete the auth_info_baileys folder, start again.');
        } else {
          console.log('🔌 Connection closed, reconnecting in 3s...');
          starting = false;
          setTimeout(startWhatsApp, 3000);
          return;
        }
      }
    });
  } catch (e) {
    console.error('Failed to start WhatsApp:', e.message);
    starting = false;
    setTimeout(startWhatsApp, 5000);
  }
}

const app = express();
app.use(express.json());

// Simple shared-secret guard for /send (set WORKER_SECRET in .env)
function requireSecret(req, res, next) {
  if (!SECRET) return next();
  if (req.headers['x-worker-secret'] === SECRET) return next();
  return res.status(401).json({ ok: false, error: 'Unauthorized: wrong/missing x-worker-secret' });
}

app.get('/health', (req, res) => res.json({ ok: true, connected, number: myNumber.split(':')[0] || null, tenant: TENANT_NAME }));
app.get('/status', (req, res) => res.json({ ok: true, connected, number: myNumber.split(':')[0] || null, tenant: TENANT_NAME }));

app.get('/qr', async (req, res) => {
  if (connected) return res.send(`<h2>✅ Connected as ${myNumber.split(':')[0]}</h2><p>WhatsApp worker is paired and ready.</p>`);
  if (!currentQr) return res.send('<h2>Starting WhatsApp…</h2><p>Wait a few seconds and refresh.</p>');
  const img = await QRCode.toDataURL(currentQr);
  res.send(`<div style="font-family:sans-serif;text-align:center;padding:24px"><h2>Scan to connect WhatsApp</h2><p>On your phone: WhatsApp → ⋮ → <b>Linked devices</b> → <b>Link a device</b> → scan</p><img src="${img}" style="width:300px;height:300px"/></div>`);
});

app.post('/send', requireSecret, async (req, res) => {
  const { to, text } = req.body || {};
  if (!to || !text) return res.status(400).json({ ok: false, error: 'to and text required' });
  if (!connected || !sock) return res.status(503).json({ ok: false, error: 'WhatsApp not connected yet — pair the worker first (scan QR at /qr)' });
  let msisdn = String(to).replace(/\D/g, '');
  if (msisdn.length === 10) msisdn = '91' + msisdn;
  try {
    await sock.sendMessage(`${msisdn}@s.whatsapp.net`, { text: String(text) });
    return res.json({ ok: true, sentTo: msisdn });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 RasoiCloud WhatsApp Worker for "${TENANT_NAME}" listening on port ${PORT}`);
  if (!SECRET) console.log('⚠️  WORKER_SECRET not set in .env — /send is open. Set a secret before going public!');
  startWhatsApp();
});
