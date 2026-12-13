import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, '../data/db.json');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || ADMIN_PASSWORD || '';
const USE_POSTGRES = Boolean(process.env.DATABASE_URL);

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function createSessionToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !SESSION_SECRET) return null;
  const parts = String(token).split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function readDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    }
  } catch {
    // Abaikan error baca file fallback
  }
  return { potensi: [], berita: [], agenda: [], pesan: [] };
}

function writeDb(data) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const session = verifySessionToken(token);

  if (!session) {
    return res.status(401).json({ message: 'Sesi admin tidak valid atau sudah berakhir.' });
  }
  req.adminUser = session;
  return next();
}

function toSlug(text) {
  return (
    String(text || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 140) || `item-${Date.now()}`
  );
}

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const app = express();
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin tidak diizinkan oleh kebijakan CORS.'));
    },
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (_req, res) => {
  if (!USE_POSTGRES) {
    return res.json({ status: 'ok', service: 'bendungan-api', database: 'json-fallback' });
  }
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok', service: 'bendungan-api', database: 'postgresql' });
  } catch (err) {
    return res.status(500).json({ status: 'error', database: 'postgresql', message: err.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    return res.status(503).json({
      message: 'Konfigurasi ADMIN_EMAIL dan ADMIN_PASSWORD belum diatur di environment server.',
    });
  }

  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (safeEqual(cleanEmail, ADMIN_EMAIL) && safeEqual(password || '', ADMIN_PASSWORD)) {
    const token = createSessionToken(ADMIN_EMAIL);
    return res.json({
      token,
      user: { name: 'Operator Desa Bendungan', email: ADMIN_EMAIL },
    });
  }
  return res.status(401).json({ message: 'Email atau kata sandi admin salah.' });
});

app.post('/api/auth/logout', requireAdminAuth, (_req, res) => {
  res.json({ ok: true });
});

// --- POTENSI DESA ---
app.get('/api/potensi', async (_req, res) => {
  if (!USE_POSTGRES) {
    return res.json(readDb().potensi);
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, slug, name, category, dusun, excerpt, description, address,
              latitude AS lat, longitude AS lng, contact, image_url AS image, featured, status
       FROM potensi_desa
       ORDER BY id DESC`
    );
    return res.json(rows);
  } catch {
    return res.status(500).json({ message: 'Gagal membaca data potensi dari PostgreSQL.' });
  }
});

app.post('/api/potensi', requireAdminAuth, async (req, res) => {
  const body = req.body || {};
  if (!USE_POSTGRES) {
    const db = readDb();
    const item = { id: Date.now(), ...body };
    db.potensi.unshift(item);
    writeDb(db);
    return res.status(201).json(item);
  }
  try {
    const slug = body.slug || `${toSlug(body.name)}-${Date.now()}`;
    const { rows } = await pool.query(
      `INSERT INTO potensi_desa (slug, name, category, dusun, excerpt, description, address, latitude, longitude, contact, image_url, featured, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id, slug, name, category, dusun, excerpt, description, address, latitude AS lat, longitude AS lng, contact, image_url AS image, featured, status`,
      [
        slug,
        body.name || 'Potensi Baru',
        body.category || 'UMKM Kuliner',
        body.dusun || 'Dusun Krajan',
        body.excerpt || '',
        body.description || '',
        body.address || '',
        body.lat ?? null,
        body.lng ?? null,
        body.contact || '',
        body.image || body.localImage || '/assets/Persawahan 1.jpg',
        Boolean(body.featured),
        body.status || 'Aktif',
      ]
    );
    return res.status(201).json(rows[0]);
  } catch {
    return res.status(500).json({ message: 'Gagal menyimpan data potensi ke PostgreSQL.' });
  }
});

app.delete('/api/potensi/:id', requireAdminAuth, async (req, res) => {
  if (!USE_POSTGRES) {
    const db = readDb();
    db.potensi = db.potensi.filter((i) => String(i.id) !== String(req.params.id));
    writeDb(db);
    return res.json({ ok: true });
  }
  try {
    await pool.query('DELETE FROM potensi_desa WHERE id = $1', [req.params.id]);
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ message: 'Gagal menghapus data potensi.' });
  }
});

// --- BERITA DESA ---
app.get('/api/berita', async (_req, res) => {
  if (!USE_POSTGRES) {
    return res.json(readDb().berita);
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, slug, title, category, published_label AS date, excerpt, content, image_url AS image
       FROM berita_desa
       ORDER BY id DESC`
    );
    return res.json(rows);
  } catch {
    return res.status(500).json({ message: 'Gagal membaca data berita dari PostgreSQL.' });
  }
});

app.post('/api/berita', requireAdminAuth, async (req, res) => {
  const body = req.body || {};
  if (!USE_POSTGRES) {
    const db = readDb();
    const item = { id: Date.now(), ...body };
    db.berita.unshift(item);
    writeDb(db);
    return res.status(201).json(item);
  }
  try {
    const slug = body.slug || `${toSlug(body.title)}-${Date.now()}`;
    const { rows } = await pool.query(
      `INSERT INTO berita_desa (slug, title, category, published_label, excerpt, content, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, slug, title, category, published_label AS date, excerpt, content, image_url AS image`,
      [
        slug,
        body.title || 'Berita Baru',
        body.category || 'Pemerintahan & BPD',
        body.date || new Date().toLocaleDateString('id-ID'),
        body.excerpt || '',
        body.content || '',
        body.image || body.localImage || '/assets/Persawahan 1.jpg',
      ]
    );
    return res.status(201).json(rows[0]);
  } catch {
    return res.status(500).json({ message: 'Gagal menyimpan berita ke PostgreSQL.' });
  }
});

app.delete('/api/berita/:id', requireAdminAuth, async (req, res) => {
  if (!USE_POSTGRES) {
    const db = readDb();
    db.berita = db.berita.filter((i) => String(i.id) !== String(req.params.id));
    writeDb(db);
    return res.json({ ok: true });
  }
  try {
    await pool.query('DELETE FROM berita_desa WHERE id = $1', [req.params.id]);
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ message: 'Gagal menghapus berita.' });
  }
});

// --- AGENDA DESA ---
app.get('/api/agenda', async (_req, res) => {
  if (!USE_POSTGRES) {
    return res.json(readDb().agenda);
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, slug, title, category, date_label AS "dateLabel", time_label AS "timeLabel", location, excerpt
       FROM agenda_desa
       ORDER BY id DESC`
    );
    return res.json(rows);
  } catch {
    return res.status(500).json({ message: 'Gagal membaca data agenda dari PostgreSQL.' });
  }
});

app.post('/api/agenda', requireAdminAuth, async (req, res) => {
  const body = req.body || {};
  if (!USE_POSTGRES) {
    const db = readDb();
    const item = { id: Date.now(), ...body };
    db.agenda.unshift(item);
    writeDb(db);
    return res.status(201).json(item);
  }
  try {
    const slug = body.slug || `${toSlug(body.title)}-${Date.now()}`;
    const { rows } = await pool.query(
      `INSERT INTO agenda_desa (slug, title, category, date_label, time_label, location, excerpt)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, slug, title, category, date_label AS "dateLabel", time_label AS "timeLabel", location, excerpt`,
      [
        slug,
        body.title || 'Agenda Baru',
        body.category || 'Pemerintahan',
        body.dateLabel || 'Jadwal Menyusul',
        body.timeLabel || '08.00 WIB – Selesai',
        body.location || 'Balai Desa Bendungan',
        body.excerpt || '',
      ]
    );
    return res.status(201).json(rows[0]);
  } catch {
    return res.status(500).json({ message: 'Gagal menyimpan agenda ke PostgreSQL.' });
  }
});

app.delete('/api/agenda/:id', requireAdminAuth, async (req, res) => {
  if (!USE_POSTGRES) {
    const db = readDb();
    db.agenda = db.agenda.filter((i) => String(i.id) !== String(req.params.id));
    writeDb(db);
    return res.json({ ok: true });
  }
  try {
    await pool.query('DELETE FROM agenda_desa WHERE id = $1', [req.params.id]);
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ message: 'Gagal menghapus agenda.' });
  }
});

// --- PESAN KONTAK WARGA ---
app.get('/api/pesan', requireAdminAuth, async (_req, res) => {
  if (!USE_POSTGRES) {
    return res.json(readDb().pesan || []);
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, nama, email, subjek, pesan, created_at
       FROM pesan_kontak
       ORDER BY created_at DESC, id DESC`
    );
    return res.json(rows);
  } catch {
    return res.status(500).json({ message: 'Gagal membaca pesan warga dari PostgreSQL.' });
  }
});

app.post('/api/pesan', async (req, res) => {
  const { nama, email, subjek, pesan } = req.body || {};
  if (!String(nama || '').trim() || !String(email || '').trim() || !String(pesan || '').trim()) {
    return res.status(400).json({ message: 'Nama, kontak, dan isi pesan wajib diisi.' });
  }

  if (!USE_POSTGRES) {
    const db = readDb();
    if (!Array.isArray(db.pesan)) db.pesan = [];
    const item = {
      id: Date.now(),
      nama: String(nama).trim(),
      email: String(email).trim(),
      subjek: String(subjek || 'Layanan Umum').trim(),
      pesan: String(pesan).trim(),
      created_at: new Date().toISOString(),
    };
    db.pesan.unshift(item);
    writeDb(db);
    return res.status(201).json(item);
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO pesan_kontak (nama, email, subjek, pesan)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nama, email, subjek, pesan, created_at`,
      [
        String(nama).trim(),
        String(email).trim(),
        String(subjek || 'Layanan Umum').trim(),
        String(pesan).trim(),
      ]
    );
    return res.status(201).json(rows[0]);
  } catch {
    return res.status(500).json({ message: 'Gagal menyimpan pesan warga ke PostgreSQL.' });
  }
});

app.delete('/api/pesan/:id', requireAdminAuth, async (req, res) => {
  if (!USE_POSTGRES) {
    const db = readDb();
    db.pesan = (db.pesan || []).filter((i) => String(i.id) !== String(req.params.id));
    writeDb(db);
    return res.json({ ok: true });
  }
  try {
    await pool.query('DELETE FROM pesan_kontak WHERE id = $1', [req.params.id]);
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ message: 'Gagal menghapus pesan warga.' });
  }
});

const PORT = process.env.PORT || 5000;
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(
      `Bendungan API berjalan di http://localhost:${PORT} (DB: ${USE_POSTGRES ? 'PostgreSQL' : 'JSON fallback'
      })`
    );
  });
}

export default app;