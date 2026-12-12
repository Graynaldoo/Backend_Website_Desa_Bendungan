import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaSql = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
const seedData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/seedData.json'), 'utf8')
);

async function runSeed() {
  await pool.query(schemaSql);

  for (const item of seedData.potensiUnggulan) {
    await pool.query(
      `INSERT INTO potensi_desa (slug, name, category, dusun, excerpt, image_url, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO NOTHING`,
      [item.slug, item.name, item.category, item.dusun, item.excerpt, item.image_url, item.featured]
    );
  }

  for (const item of seedData.beritaTerbaru) {
    await pool.query(
      `INSERT INTO berita_desa (slug, title, category, published_label, excerpt, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO NOTHING`,
      [item.slug, item.title, item.category, item.published_label, item.excerpt, item.image_url]
    );
  }

  console.log('Seed PostgreSQL selesai.');
  await pool.end();
}

runSeed().catch((err) => {
  console.error('Gagal seed database:', err);
  process.exit(1);
});
