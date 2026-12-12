CREATE TABLE IF NOT EXISTS potensi_desa (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(160) UNIQUE NOT NULL,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(100) NOT NULL,
  dusun VARCHAR(100) NOT NULL,
  excerpt TEXT NOT NULL,
  description TEXT,
  address TEXT,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  contact VARCHAR(100),
  image_url TEXT NOT NULL,
  featured BOOLEAN DEFAULT FALSE,
  status VARCHAR(40) DEFAULT 'Aktif',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS berita_desa (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(180) UNIQUE NOT NULL,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(100) NOT NULL,
  published_label VARCHAR(60) NOT NULL,
  excerpt TEXT NOT NULL,
  content TEXT,
  image_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agenda_desa (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(180) UNIQUE NOT NULL,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(100) NOT NULL,
  date_label VARCHAR(100) NOT NULL,
  time_label VARCHAR(100),
  location VARCHAR(160),
  excerpt TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS galeri_foto (
  id SERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(100),
  image_url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pelayanan_warga (
  id SERIAL PRIMARY KEY,
  layanan VARCHAR(180) NOT NULL,
  keterangan TEXT NOT NULL,
  jam_layanan VARCHAR(140),
  kontak VARCHAR(100),
  status VARCHAR(40) DEFAULT 'Aktif',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS perangkat_desa (
  id SERIAL PRIMARY KEY,
  jabatan VARCHAR(160) NOT NULL,
  unit VARCHAR(140),
  nama VARCHAR(180) NOT NULL,
  wilayah VARCHAR(120),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pesan_kontak (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(140) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subjek VARCHAR(180) NOT NULL,
  pesan TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
