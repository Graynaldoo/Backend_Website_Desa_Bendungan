# Website Resmi Desa Bendungan — Frontend

Aplikasi antarmuka web (Frontend) untuk **Sistem Informasi & Potensi Desa Bendungan**, Kecamatan Gondang, Kabupaten Tulungagung, Jawa Timur. Platform ini dirancang sebagai pusat informasi publik desa sekaligus katalog digital untuk memperkenalkan potensi wilayah dan produk UMKM lokal kepada masyarakat luas.

---

## Fitur Utama

### Halaman Publik
- **Beranda (`HomePage`)**: Banner utama (*hero slideshow*), ringkasan statistik wilayah & kependudukan, pintasan layanan berbasis peran pengguna, serta peta interaktif desa.
- **Profil Desa (`ProfilDesaPage`)**: Sejarah desa, data administratif dan batas wilayah (Dusun Krajan & Dusun Patoman), visi & misi, bagan struktur pemerintahan desa (SOTK), lembaga kemasyarakatan, arsip peta sketsa desa (skala 1:15.000), serta pratinjau Dashboard Analitik Desa (Tableau Public versi Desktop & Mobile).
- **Katalog Potensi & UMKM (`PotensiPage` & `PotensiDetailPage`)**: Daftar titik potensi dan pelaku UMKM lokal lengkap dengan filter kategori, pencarian, koordinat lokasi, dan paginasi.
- **Peta Wilayah Interaktif (`PetaWilayahPage`)**: Visualisasi peta berbasis **Leaflet** dengan mode tampilan Satelit dan OpenStreetMap, delineasi batas wilayah desa, filter kategori titik sebaran, serta panel detail lokasi.
- **Berita, Agenda & Kalender (`BeritaAgendaPage` & `BeritaDetailPage`)**: Publikasi berita kegiatan desa, pengumuman, kalender agenda interaktif, dan daftar jadwal kegiatan warga.
- **Kontak & Layanan (`KontakPage`)**: Informasi kontak pelayanan resmi desa, formulir pesan, FAQ, serta peta lokasi Balai Desa Bendungan.

### Portal Pengelola (Admin Dashboard)
- **Autentikasi Admin (`AdminLoginPage`)**: Halaman masuk khusus pengelola desa yang terhubung dengan layanan autentikasi backend.
- **Manajemen Konten (`AdminDashboardPage`)**: Pengelolaan data Potensi & UMKM, Berita Desa, Agenda Kegiatan, dan Data Perangkat Desa secara terpusat.

---

## Teknologi yang Digunakan

- **Framework**: React 18 + Vite
- **Routing**: React Router DOM v6
- **Peta Interaktif**: Leaflet
- **Styling**: CSS Modular & Responsive Layout (`FilterSelect`, `ScrollReveal`, `SmartImage`)

---

## Struktur Direktori

```text
frontend/
├── public/
│   └── assets/                # Aset gambar statis (header, UMKM, berita, struktur, peta, analitik)
├── src/
│   ├── components/            # Komponen UI reusable (Navbar, Footer, InteractiveVillageMap, FilterSelect, dll.)
│   ├── data/                  # Data statis & fallback katalog potensi, berita, agenda, dan profil desa
│   ├── pages/                 # Halaman publik dan halaman portal admin
│   ├── App.jsx                # Konfigurasi routing utama
│   └── main.jsx               # Entry point aplikasi React
├── index.html
├── package.json
└── vite.config.js
