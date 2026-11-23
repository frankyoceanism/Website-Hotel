# Backend (Flask)

    pip install -r requirements.txt
    # import database/hotel.sql ke MySQL/MariaDB (database: hotel)
    python app.py            # http://localhost:5000

Konfigurasi lewat environment variable (semua opsional untuk lokal):

| Variabel | Default | Keterangan |
|---|---|---|
| `SECRET_KEY` | dibuat otomatis di `.secret_key` | kunci sesi, jangan dibagikan |
| `DB_HOST` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | localhost / root / (kosong) / hotel | koneksi MySQL |
| `FRONTEND_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | asal frontend yang boleh akses `/api` (pisah koma) |
| `SESSION_COOKIE_SECURE` | `0` | isi `1` kalau sudah HTTPS |
| `FLASK_DEBUG` | `0` | isi `1` hanya di komputer sendiri |

Booking `menunggu` yang lewat 2 jam otomatis menjadi `batal` (dijalankan setiap kali
endpoint booking / kamar / admin diakses), jadi kamarnya bebas lagi.
