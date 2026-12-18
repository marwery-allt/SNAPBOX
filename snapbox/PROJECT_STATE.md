# PROJECT CHECKPOINT

PROJECT: SNAPBOX (photobooth online + booking event)
OBJECTIVE: Aplikasi full-stack Node/Express/SQLite + SPA vanilla; booth kamera browser (canvas), template, booking, admin.
REQUIREMENTS: foto tidak diunggah; booking jujur (tanpa klaim terkirim sebelum server menyimpan); admin dilindungi server; tes hanya diklaim jika dijalankan.
COMPLETED: server.js, schema.sql, public/ (index.html, style.css, app.js), tests/e2e.py (58 pemeriksaan lulus), tests/camera_errors.py (4 error kamera lulus), README.md, zip.
CURRENT STATUS: Selesai dan teruji di Chromium headless dengan kamera palsu.
UNFINISHED TASKS: tidak ada untuk lingkup brief; lihat README bagian "Belum dikonfigurasi".
IMPORTANT DECISIONS: SQLite bawaan Node (node:sqlite) + express satu-satunya dependensi; semua data paket/galeri/template adalah contoh; ctx.filter tidak dipakai (filter per-piksel agar jalan di iOS Safari).
BLOCKERS: tidak ada. Belum diuji di iPhone/Android sungguhan.
RELEVANT FILES: /mnt/user-data/outputs/snapbox.zip, folder /home/claude/snapbox
NEXT ACTION: pengguna mencoba di perangkat nyata; perbaiki temuan.
LAST UPDATED: 2026-12-15
