# SNAPBOX — Online Photobooth & Event Booking

Node.js 22.13+ · Express 4 · SQLite bawaan Node (`node:sqlite`) · SPA vanilla JS. Satu-satunya dependensi: `express`.

## Struktur
```
server.js      API publik, booking, auth admin, CRUD admin, upload
schema.sql     Skema database (users, sessions, packages, templates, gallery, bookings)
public/        index.html, style.css, app.js (booth kamera, engine canvas, halaman, admin)
uploads/       Gambar galeri (hasil validasi tipe + magic bytes)
tests/         e2e.py (Playwright), camera_errors.py
.env.example   Variabel lingkungan
PROJECT_STATE.md  Checkpoint pengerjaan
```

## Menjalankan
```
npm install
export ADMIN_PASSWORD='ganti-ini-123'      # admin dibuat saat DB kosong (kosong = password acak dicetak sekali)
npm start                                  # http://localhost:3000
```
Admin: `admin@snapbox.test` (ubah dengan `ADMIN_EMAIL`), halaman `#/admin`. Database dan data contoh dibuat otomatis.
**Kamera hanya bisa dipakai lewat HTTPS atau `localhost`.** Di Termux: buka `http://localhost:3000` di browser HP yang sama.

## Tes
```
PORT=3101 DB_PATH=/tmp/t.db ADMIN_PASSWORD=AdminPass123 node server.js &
pip install playwright && playwright install chromium
python3 tests/e2e.py && python3 tests/camera_errors.py
```
Tes memakai kamera palsu Chromium (`--use-fake-device-for-media-stream`), bukan kamera fisik.

## Deploy
Host Node 22.13+ dengan disk persisten (`data/`, `uploads/`) di belakang HTTPS; set `NODE_ENV=production` (cookie `Secure`), `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Skala besar: pindahkan SQLite ke PostgreSQL dan uploads ke object storage.

## Privasi & keamanan
Foto booth diproses di canvas browser dan tidak dikirim ke server mana pun. Kamera baru diminta setelah tombol "Mulai Kamera" ditekan dan dimatikan saat pindah halaman. Server: password scrypt, sesi HttpOnly + SameSite=Strict, header `x-requested-with` (CSRF), rate limit, SQL berparameter, validasi input, CSP ketat, upload dicek magic bytes, otorisasi admin di server.

## Belum dikonfigurasi / batasan
- Booking hanya tersimpan di database server. **Tidak ada email atau notifikasi** ke pemilik bisnis (belum dikonfigurasi); admin harus membuka dashboard.
- Paket, template, dan "galeri" adalah data contoh; kotak galeri tanpa foto bertanda "Contoh tampilan". Tidak ada testimoni.
- Satu akun admin dari env; belum ada reset password atau banyak admin.
- Rate limit di memori. Belum diuji beban atau di iPhone/Android fisik; tes kamera memakai kamera palsu.
- Pengambilan foto selalu rasio 4:3; filter dihitung per-piksel (lebih lambat dari filter bawaan canvas, tapi jalan di iOS).
