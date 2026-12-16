import calendar
import hashlib
import os
import re
import secrets
import smtplib
import time
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from email.message import EmailMessage

import mysql.connector
from flask import (Flask, abort, flash, g, jsonify, redirect,
                   render_template, request, session)
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def baca_secret_key():
    """Kunci sesi: dari env SECRET_KEY, kalau tidak ada dari file .secret_key.
    File dibuat otomatis (acak) kalau belum ada. Jangan di-commit / dibagikan."""
    dari_env = os.environ.get("SECRET_KEY")
    if dari_env:
        return dari_env
    path = os.path.join(BASE_DIR, ".secret_key")
    try:
        with open(path, encoding="utf-8") as f:
            kunci = f.read().strip()
        if len(kunci) >= 32:
            return kunci
    except FileNotFoundError:
        pass
    kunci = secrets.token_hex(32)
    with open(path, "w", encoding="utf-8") as f:
        f.write(kunci)
    return kunci


app = Flask(__name__)
app.secret_key = baca_secret_key()
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_HTTPONLY"] = True
# set SESSION_COOKIE_SECURE=1 kalau sudah memakai HTTPS
app.config["SESSION_COOKIE_SECURE"] = os.environ.get("SESSION_COOKIE_SECURE") == "1"

DB = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "user": os.environ.get("DB_USER", "root"),
    "password": os.environ.get("DB_PASSWORD", ""),
    "database": os.environ.get("DB_NAME", "hotel"),
}

# alamat frontend React yang boleh akses /api (pisahkan dengan koma)
FRONTEND = [o.strip() for o in os.environ.get(
    "FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",") if o.strip()]
BATAS_BAYAR_JAM = 1
MAKS_MALAM = 60
MAKS_TAMU = 20
BANK = ["BCA", "MANDIRI", "BNI"]
STATUS_API = {
    "menunggu pembayaran": "pending",
    "menunggu verifikasi": "pending_verification",
    "lunas": "paid",
    "batal": "cancelled",
    "kedaluwarsa": "expired",
}
STATUS_KAMAR_API = {"tersedia": "available", "tidak tersedia": "unavailable"}
STATUS_KAMAR_DB = {"available": "Tersedia", "unavailable": "Tidak Tersedia"}

# batas percobaan login gagal: MAKS_GAGAL kali per JENDELA_DETIK per (ip, username)
MAKS_GAGAL = 5
JENDELA_DETIK = 300
_gagal_login = {}

# ---------- forgot password (simulasi email lokal/demo) ----------
# EMAIL_MODE harus DISET secara eksplisit: "console" = simulasi cetak tautan
# reset ke terminal backend (hanya untuk demo lokal). Kosong/"off" = tidak ada
# pengiriman simulasi. Nilai lain ditolak saat startup supaya mode simulasi
# tidak bisa menyala hanya karena lupa/default.
EMAIL_MODE = os.environ.get("EMAIL_MODE", "").strip().lower()
APP_ENV = os.environ.get(
    "APP_ENV", "development"
).strip().lower()
FRONTEND_URL = os.environ.get("FRONTEND_URL", FRONTEND[0] if FRONTEND else "http://localhost:5173")
SMTP_HOST = os.environ.get("SMTP_HOST", "").strip()
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USERNAME = os.environ.get("SMTP_USERNAME", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_FROM = os.environ.get("SMTP_FROM", SMTP_USERNAME).strip()
RESET_TOKEN_MENIT = 15
MAKS_MINTA_RESET = 5
_minta_reset = {}


def validasi_mode_email():
    if APP_ENV not in ("development", "production"):
        raise RuntimeError("APP_ENV must be development or production.")
    if EMAIL_MODE not in ("", "off", "console", "smtp"):
        raise RuntimeError(
            "EMAIL_MODE tidak valid. Gunakan console di development atau smtp di production.")
    if EMAIL_MODE == "console" and APP_ENV != "development":
        raise RuntimeError("EMAIL_MODE=console hanya boleh digunakan di development.")
    if APP_ENV == "production" and (EMAIL_MODE != "smtp" or not SMTP_HOST or not SMTP_FROM):
        raise RuntimeError("Production requires EMAIL_MODE=smtp, SMTP_HOST, and SMTP_FROM.")


validasi_mode_email()


def hash_token(token):
    """Hash SHA-256 token reset. Yang disimpan di DB hanya hash ini."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def reset_terlalu_sering(email):
    kunci = (request.remote_addr, email)
    sekarang = time.time()
    percobaan = [t for t in _minta_reset.get(kunci, []) if sekarang - t < JENDELA_DETIK]
    _minta_reset[kunci] = percobaan
    return len(percobaan) >= MAKS_MINTA_RESET


def catat_minta_reset(email):
    _minta_reset.setdefault((request.remote_addr, email), []).append(time.time())


def kirim_email_reset(email, reset_url):
    """Send reset links through local console simulation or configured SMTP."""
    if EMAIL_MODE == "console" and APP_ENV == "development":
        print("\n===== [SIMULASI EMAIL] Permintaan reset password =====")
        print(f"Kepada       : {email}")
        print(f"Tautan reset : {reset_url}")
        print("Tautan berlaku 15 menit. (mode simulasi lokal/demo)\n")
        return True
    if EMAIL_MODE != "smtp":
        return False

    message = EmailMessage()
    message["Subject"] = "Reset password Gloriana"
    message["From"] = SMTP_FROM
    message["To"] = email
    message.set_content(f"Gunakan tautan ini untuk reset password (berlaku 15 menit):\n{reset_url}\n")
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as mail:
        mail.starttls()
        if SMTP_USERNAME:
            mail.login(SMTP_USERNAME, SMTP_PASSWORD)
        mail.send_message(message)
    return True


# ---------- database ----------

def get_db():
    if "db" not in g:
        g.db = mysql.connector.connect(autocommit=True, **DB)
    return g.db


@app.teardown_appcontext
def tutup_db(e=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def ambil_semua(sql, params=()):
    cur = get_db().cursor(dictionary=True, buffered=True)
    cur.execute(sql, params)
    hasil = cur.fetchall()
    cur.close()
    return hasil


def ambil_satu(sql, params=()):
    cur = get_db().cursor(dictionary=True, buffered=True)
    cur.execute(sql, params)
    hasil = cur.fetchone()
    cur.close()
    return hasil


def jalankan(sql, params=()):
    cur = get_db().cursor(buffered=True)
    cur.execute(sql, params)
    id_baru = cur.lastrowid
    cur.close()
    return id_baru


@contextmanager
def transaksi():
    """Semua perintah di dalam blok ini berhasil bersama atau batal bersama."""
    db = get_db()
    db.start_transaction()
    try:
        yield
        db.commit()
    except Exception:
        db.rollback()
        raise


def sekarang_utc():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def sweep_kedaluwarsa():
    """Booking 'menunggu pembayaran' yang lewat batas bayar otomatis jadi 'batal',
    supaya kamarnya bebas lagi.
    Booking 'menunggu verifikasi' tidak kedaluwarsa (tunggu admin verifikasi)."""
    jalankan("UPDATE bookings SET status = 'batal' "
             "WHERE LOWER(status) = 'menunggu pembayaran' "
             "AND expires_at IS NOT NULL AND expires_at < %s",
             (sekarang_utc(),))


# alamat yang membaca / menghitung ketersediaan, jadi perlu sweep dulu
PREFIX_SWEEP = ("/api/bookings", "/api/rooms", "/api/room-types", "/api/admin",
                "/bookings", "/bayar", "/batal", "/riwayat", "/admin", "/hotel")


@app.before_request
def jalankan_sweep():
    if request.method != "OPTIONS" and request.path.startswith(PREFIX_SWEEP):
        sweep_kedaluwarsa()


# ---------- helper ----------

@app.template_filter("rupiah")
def rupiah(nilai):
    try:
        return "Rp" + f"{int(nilai):,}".replace(",", ".")
    except (TypeError, ValueError):
        return "Rp0"


def halaman_error(pesan, kode=400):
    return render_template("error.html", pesan=pesan, kode=kode,
                           petunjuk=None, detail=None), kode


def ke_int(nilai):
    """Ubah ke int bulat, atau None kalau bukan angka bulat yang wajar."""
    if isinstance(nilai, bool):
        return None
    if isinstance(nilai, int):
        return nilai
    if isinstance(nilai, float) and nilai.is_integer():
        return int(nilai)
    if isinstance(nilai, str) and nilai.strip().isdigit():
        return int(nilai.strip())
    return None


def login_terkunci(username):
    kunci = (request.remote_addr, username.lower())
    sekarang = time.time()
    percobaan = [t for t in _gagal_login.get(kunci, []) if sekarang - t < JENDELA_DETIK]
    _gagal_login[kunci] = percobaan
    return len(percobaan) >= MAKS_GAGAL


def catat_gagal(username):
    _gagal_login.setdefault((request.remote_addr, username.lower()), []).append(time.time())


def reset_gagal(username):
    _gagal_login.pop((request.remote_addr, username.lower()), None)


@app.context_processor
def kirim_csrf():
    if "csrf_token" not in session:
        session["csrf_token"] = secrets.token_hex(16)
    return {"csrf_token": session["csrf_token"]}


@app.before_request
def cek_csrf():
    # form biasa harus bawa csrf_token, /api punya aturan sendiri
    if request.method == "POST" and not request.path.startswith("/api/"):
        token = session.get("csrf_token")
        if not token or not secrets.compare_digest(
                token, request.form.get("csrf_token", "")):
            abort(400)


def harus_login(f):
    def bungkus(*args, **kwargs):
        if "id_user" not in session:
            return redirect("/login")
        return f(*args, **kwargs)
    bungkus.__name__ = f.__name__
    return bungkus


def harus_admin(f):
    def bungkus(*args, **kwargs):
        if "id_user" not in session:
            return redirect("/login")
        if session.get("role") not in ("admin", "owner"):
            return halaman_error("Halaman ini khusus admin.", 403)
        return f(*args, **kwargs)
    bungkus.__name__ = f.__name__
    return bungkus


@app.errorhandler(400)
def error_400(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Bad request."}), 400
    return halaman_error("Halaman kedaluwarsa. Muat ulang lalu coba lagi.", 400)


@app.errorhandler(404)
def error_404(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Not found."}), 404
    return halaman_error("Halaman tidak ditemukan.", 404)


@app.errorhandler(405)
def error_405(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Method not allowed."}), 405
    return halaman_error("Metode tidak diizinkan.", 405)


@app.errorhandler(500)
def error_500(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Server error."}), 500
    return halaman_error("Terjadi kesalahan di server.", 500)


# ---------- login, register ----------

@app.route("/")
def home():
    return redirect("/hotel")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET":
        return render_template("login.html")

    username = request.form.get("username", "").strip()
    password = request.form.get("password", "")

    if login_terkunci(username):
        flash("Terlalu banyak percobaan. Coba lagi beberapa menit lagi.", "error")
        return redirect("/login")

    user = ambil_satu("SELECT * FROM users WHERE username = %s", (username,))
    if user is None or not check_password_hash(user["password"], password):
        catat_gagal(username)
        flash("Username atau password salah.", "error")
        return redirect("/login")

    reset_gagal(username)
    session.clear()
    session["id_user"] = user["id_user"]
    session["username"] = user["username"]
    session["role"] = user["role"]

    if user["role"] in ("admin", "owner"):
        return redirect("/admin")
    return redirect("/hotel")


@app.route("/logout")
def logout():
    session.clear()
    return redirect("/login")


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "GET":
        return render_template("register.html")

    username = request.form.get("username", "").strip()
    email = request.form.get("email", "").strip().lower()
    password = request.form.get("password", "")

    if not username or not email or not password:
        flash("Semua field wajib diisi.", "error")
        return redirect("/register")

    if len(username) > 50 or len(email) > 100 or len(password) > 128:
        flash("Data terlalu panjang.", "error")
        return redirect("/register")

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        flash("Format email tidak valid.", "error")
        return redirect("/register")

    if len(password) < 6:
        flash("Password minimal 6 karakter.", "error")
        return redirect("/register")

    ada = ambil_satu("SELECT 1 AS x FROM users WHERE username = %s", (username,))
    if ada:
        flash("Username sudah dipakai.", "error")
        return redirect("/register")

    ada = ambil_satu("SELECT 1 AS x FROM users WHERE email = %s", (email,))
    if ada:
        flash("Email sudah terdaftar.", "error")
        return redirect("/register")

    try:
        jalankan("INSERT INTO users (username, email, password, role) "
                 "VALUES (%s, %s, %s, 'customer')",
                 (username, email, generate_password_hash(password)))
    except mysql.connector.IntegrityError:
        flash("Username atau email sudah dipakai.", "error")
        return redirect("/register")
    flash("Pendaftaran berhasil. Silakan login.", "ok")
    return redirect("/login")


# ---------- kamar ----------

@app.route("/hotel")
@harus_login
def hotel():
    if session["role"] in ("admin", "owner"):
        return redirect("/admin")

    rooms = ambil_semua("SELECT * FROM rooms ORDER BY id_room")
    return render_template("rooms.html", rooms=rooms)


# ---------- booking (halaman web lama) ----------

@app.route("/bookings/<int:id_room>", methods=["GET", "POST"])
@harus_login
def booking(id_room):
    if session["role"] in ("admin", "owner"):
        flash("Admin tidak bisa memesan kamar.", "error")
        return redirect("/admin")

    room = ambil_satu("SELECT * FROM rooms WHERE id_room = %s", (id_room,))
    if room is None:
        return halaman_error("Kamar tidak ditemukan.", 404)

    if room["status"].lower() != "tersedia":
        flash("Kamar ini sedang tidak tersedia.", "error")
        return redirect("/hotel")

    addons = ambil_semua("SELECT * FROM addons ORDER BY nama_addon")

    if request.method == "GET":
        return render_template("booking.html", room=room, addons=addons)

    balik = f"/bookings/{id_room}"
    masuk, keluar, malam, error = cek_tanggal(
        request.form.get("tanggal_checkin", ""),
        request.form.get("tanggal_checkout", ""))
    if error:
        flash(error, "error")
        return redirect(balik)

    # harga add-on diambil dari database
    addon_dipilih = []
    for id_addon in sorted(set(request.form.getlist("addons"))):
        if not id_addon.isdigit():
            continue
        a = ambil_satu("SELECT * FROM addons WHERE id_addon = %s", (id_addon,))
        if a is None:
            continue
        if a["status"].lower() != "tersedia":
            flash(f"Add-on {a['nama_addon']} sedang tidak tersedia.", "error")
            return redirect(balik)
        addon_dipilih.append(a)

    batas = sekarang_utc() + timedelta(hours=BATAS_BAYAR_JAM)
    with transaksi():
        # kunci baris kamar supaya dua orang tidak memesan kamar yang sama
        ambil_satu("SELECT id_room FROM rooms WHERE id_room = %s FOR UPDATE",
                   (id_room,))
        if kamar_bentrok(id_room, masuk, keluar):
            flash("Kamar sudah dibooking pada tanggal tersebut.", "error")
            return redirect(balik)

        total = malam * int(room["harga_per_malam"]) + sum(
            int(a["harga"]) for a in addon_dipilih)
        id_booking = jalankan(
            "INSERT INTO bookings (id_user, id_room, tanggal_checkin, "
            "tanggal_checkout, jumlah_tamu, total_harga, status, expires_at) "
            "VALUES (%s, %s, %s, %s, 1, %s, 'Menunggu Pembayaran', %s)",
            (session["id_user"], id_room, masuk, keluar, total, batas))
        jalankan(
            "INSERT INTO booking_rooms (id_booking, id_room, tipe_kamar, qty, "
            "price_per_night, capacity_snapshot) VALUES (%s, %s, %s, 1, %s, %s)",
            (id_booking, id_room, room["tipe_kamar"], room["harga_per_malam"], room["kapasitas"]))
        for a in addon_dipilih:
            jalankan("INSERT INTO booking_addons (id_booking, id_addon) "
                     "VALUES (%s, %s)", (id_booking, a["id_addon"]))

    flash("Booking berhasil dibuat. Silakan lakukan pembayaran.", "ok")
    return redirect(f"/bayar/{id_booking}")


def kamar_bentrok(id_room, tgl_masuk, tgl_keluar):
    room = ambil_satu("SELECT jumlah_kamar FROM rooms WHERE id_room = %s", (id_room,))
    used = ambil_satu("""
        SELECT COALESCE(SUM(br.qty), 0) AS used_stock
        FROM booking_rooms br
        JOIN bookings b ON b.id_booking = br.id_booking
        WHERE br.id_room = %s
          AND LOWER(b.status) IN ('menunggu pembayaran', 'menunggu verifikasi', 'lunas')
          AND b.tanggal_checkin < %s
          AND b.tanggal_checkout > %s
    """, (id_room, tgl_keluar, tgl_masuk))
    return room is None or int(used["used_stock"]) >= int(room["jumlah_kamar"])


@app.route("/riwayat")
@harus_login
def riwayat():
    sql = """
        SELECT bookings.*, users.username, rooms.tipe_kamar
        FROM bookings
        JOIN users ON bookings.id_user = users.id_user
        JOIN rooms ON bookings.id_room = rooms.id_room
    """
    if session["role"] in ("admin", "owner"):
        data = ambil_semua(sql + " ORDER BY bookings.id_booking DESC")
    else:
        data = ambil_semua(
            sql + " WHERE bookings.id_user = %s "
                  "ORDER BY bookings.id_booking DESC",
            (session["id_user"],))
    return render_template("bookings.html", bookings=data)


# ---------- pembayaran & pembatalan (halaman web lama) ----------

@app.route("/bayar/<int:id_booking>", methods=["GET", "POST"])
@harus_login
def bayar(id_booking):
    data = ambil_satu("""
        SELECT bookings.*, users.username, rooms.tipe_kamar
        FROM bookings
        JOIN users ON bookings.id_user = users.id_user
        JOIN rooms ON bookings.id_room = rooms.id_room
        WHERE bookings.id_booking = %s
    """, (id_booking,))

    if data is None:
        return halaman_error("Booking tidak ditemukan.", 404)

    if session["role"] not in ("admin", "owner") and data["id_user"] != session["id_user"]:
        return halaman_error("Akses ditolak.", 403)

    status = data["status"].lower()
    if status == "lunas":
        return redirect("/riwayat")
    if status == "batal":
        flash("Booking ini sudah dibatalkan atau kedaluwarsa.", "error")
        return redirect("/riwayat")

    if request.method == "POST":
        jalankan("UPDATE bookings SET status = 'Menunggu Verifikasi', confirmed_at = %s "
                 "WHERE id_booking = %s AND LOWER(status) = 'menunggu pembayaran'",
                 (sekarang_utc(), id_booking))
        flash("Konfirmasi transfer dikirim. Menunggu verifikasi admin.", "ok")
        return redirect("/riwayat")

    return render_template("payment.html", booking=data)


@app.route("/batal/<int:id_booking>", methods=["POST"])
@harus_login
def batal(id_booking):
    data = ambil_satu("SELECT id_user, status FROM bookings "
                      "WHERE id_booking = %s", (id_booking,))
    if data is None:
        return halaman_error("Booking tidak ditemukan.", 404)

    admin = session["role"] in ("admin", "owner")
    if not admin and data["id_user"] != session["id_user"]:
        return halaman_error("Akses ditolak.", 403)

    status = data["status"].lower()
    if status == "batal":
        flash("Booking sudah dibatalkan sebelumnya.", "error")
    elif status == "lunas" and not admin:
        flash("Booking yang sudah lunas hanya bisa dibatalkan oleh admin.", "error")
    else:
        jalankan("UPDATE bookings SET status = 'batal' WHERE id_booking = %s",
                 (id_booking,))
        flash("Booking dibatalkan.", "ok")

    return redirect("/riwayat")


# ---------- admin (halaman web lama) ----------

@app.route("/admin")
@harus_admin
def admin():
    return render_template(
        "admin.html",
        rooms=ambil_semua("SELECT * FROM rooms ORDER BY id_room"),
        users=ambil_semua("SELECT id_user, username, email, role FROM users"),
        bookings=ambil_semua("""
            SELECT bookings.*, users.username, rooms.tipe_kamar
            FROM bookings
            JOIN users ON bookings.id_user = users.id_user
            JOIN rooms ON bookings.id_room = rooms.id_room
            ORDER BY bookings.id_booking DESC
        """),
        addons=ambil_semua("SELECT * FROM addons ORDER BY nama_addon"),
    )


@app.route("/admin/kamar/tambah", methods=["POST"])
@harus_admin
def tambah_kamar():
    tipe = request.form.get("tipe_kamar", "").strip()
    harga = request.form.get("harga_per_malam", "").strip()
    kapasitas = request.form.get("kapasitas", "").strip()

    if (not tipe or len(tipe) > 50 or not harga.isdigit() or int(harga) <= 0
            or not kapasitas.isdigit() or not 1 <= int(kapasitas) <= MAKS_TAMU):
        flash("Data kamar tidak valid.", "error")
        return redirect("/admin")

    jalankan("INSERT INTO rooms (tipe_kamar, harga_per_malam, "
             "kapasitas, status) VALUES (%s, %s, %s, 'Tersedia')",
             (tipe, harga, kapasitas))
    flash("Kamar ditambahkan.", "ok")
    return redirect("/admin")


@app.route("/admin/kamar/<int:id_room>/status", methods=["POST"])
@harus_admin
def status_kamar(id_room):
    baru = request.form.get("status")
    if baru not in ("Tersedia", "Tidak Tersedia"):
        abort(400)

    jalankan("UPDATE rooms SET status = %s WHERE id_room = %s", (baru, id_room))
    flash("Status kamar diperbarui.", "ok")
    return redirect("/admin")


@app.route("/admin/kamar/<int:id_room>/hapus", methods=["POST"])
@harus_admin
def hapus_kamar(id_room):
    # kamar yang sudah pernah dibooking tidak boleh dihapus (riwayatnya hilang)
    pakai = ambil_satu("SELECT COUNT(*) AS n FROM bookings WHERE id_room = %s",
                       (id_room,))
    if pakai["n"] > 0:
        flash("Kamar ini punya riwayat booking. Nonaktifkan saja.", "error")
        return redirect("/admin")

    jalankan("DELETE FROM rooms WHERE id_room = %s", (id_room,))
    flash("Kamar dihapus.", "ok")
    return redirect("/admin")


@app.route("/admin/user/<int:id_user>/hapus", methods=["POST"])
@harus_admin
def hapus_user(id_user):
    if id_user == session["id_user"]:
        flash("Kamu tidak bisa menghapus akunmu sendiri.", "error")
        return redirect("/admin")

    pakai = ambil_satu("SELECT COUNT(*) AS n FROM bookings WHERE id_user = %s",
                       (id_user,))
    if pakai["n"] > 0:
        flash("User ini punya riwayat booking, tidak bisa dihapus.", "error")
        return redirect("/admin")

    jalankan("DELETE FROM users WHERE id_user = %s", (id_user,))
    flash("User dihapus.", "ok")
    return redirect("/admin")


@app.route("/admin/addon/<int:id_addon>/hapus", methods=["POST"])
@harus_admin
def hapus_addon(id_addon):
    pakai = ambil_satu("SELECT COUNT(*) AS n FROM booking_addons "
                       "WHERE id_addon = %s", (id_addon,))
    if pakai["n"] > 0:
        flash("Add-on ini sudah dipakai di booking. Nonaktifkan saja.", "error")
        return redirect("/admin")

    jalankan("DELETE FROM addons WHERE id_addon = %s", (id_addon,))
    flash("Add-on dihapus.", "ok")
    return redirect("/admin")


@app.route("/admin/addon/tambah", methods=["POST"])
@harus_admin
def tambah_addon():
    nama = request.form.get("nama_addon", "").strip()
    harga = request.form.get("harga", "").strip()

    if not nama or len(nama) > 100 or not harga.isdigit() or int(harga) <= 0:
        flash("Data add-on tidak valid.", "error")
        return redirect("/admin")

    jalankan("INSERT INTO addons (nama_addon, harga) VALUES (%s, %s)",
             (nama, harga))
    flash("Add-on ditambahkan.", "ok")
    return redirect("/admin")


@app.route("/admin/addon/<int:id_addon>/status", methods=["POST"])
@harus_admin
def status_addon(id_addon):
    baru = request.form.get("status")
    if baru not in ("Tersedia", "Tidak Tersedia"):
        abort(400)

    jalankan("UPDATE addons SET status = %s WHERE id_addon = %s",
             (baru, id_addon))
    flash("Status add-on diperbarui.", "ok")
    return redirect("/admin")


# =====================================================================
# API JSON untuk frontend React (alamat berawalan /api)
# =====================================================================

def api_error(pesan, kode):
    return jsonify({"error": pesan}), kode


@app.before_request
def cek_json_api():
    # POST ke /api harus JSON, jadi tidak bisa dikirim dari form web lain
    if request.path.startswith("/api/") and request.method in ("POST", "PATCH"):
        if not request.is_json:
            return api_error("Content-Type must be application/json.", 415)


@app.after_request
def pasang_cors(resp):
    asal = request.headers.get("Origin")
    if request.path.startswith("/api/") and asal in FRONTEND:
        resp.headers["Access-Control-Allow-Origin"] = asal
        resp.headers["Access-Control-Allow-Credentials"] = "true"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, PUT, DELETE, OPTIONS"
        resp.headers["Vary"] = "Origin"
    return resp


def api_harus_login(f):
    def bungkus(*args, **kwargs):
        if "id_user" not in session:
            return api_error("Please sign in first.", 401)
        return f(*args, **kwargs)
    bungkus.__name__ = f.__name__
    return bungkus


def api_harus_admin(f):
    """Decorator: requires admin or owner role."""
    def bungkus(*args, **kwargs):
        if "id_user" not in session:
            return api_error("Please sign in first.", 401)
        role = session.get("role")
        if role not in ("admin", "owner"):
            return api_error("Admin access only.", 403)
        return f(*args, **kwargs)
    bungkus.__name__ = f.__name__
    return bungkus


def api_harus_owner(f):
    """Decorator: requires owner role only."""
    def bungkus(*args, **kwargs):
        if "id_user" not in session:
            return api_error("Please sign in first.", 401)
        if session.get("role") != "owner":
            return api_error("Owner access only.", 403)
        return f(*args, **kwargs)
    bungkus.__name__ = f.__name__
    return bungkus


def data_user(u):
    return {"id": u["id_user"], "name": u["username"],
            "username": u["username"], "role": u["role"]}


# ---------- akun ----------

@app.route("/api/me")
def api_me():
    if "id_user" not in session:
        return jsonify({"loggedIn": False})
    u = ambil_satu("SELECT id_user, username, role FROM users "
                   "WHERE id_user = %s", (session["id_user"],))
    if u is None:
        session.clear()
        return jsonify({"loggedIn": False})
    session["role"] = u["role"]
    return jsonify({"loggedIn": True, "user": data_user(u)})


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not username or len(username) > 50:
        return api_error("Username is required (max 50 characters).", 400)
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) or len(email) > 100:
        return api_error("Please enter a valid email address.", 400)
    if not 6 <= len(password) <= 128:
        return api_error("Password must be 6 to 128 characters.", 400)

    if ambil_satu("SELECT 1 AS x FROM users WHERE username = %s", (username,)):
        return api_error("Username is already taken.", 409)
    if ambil_satu("SELECT 1 AS x FROM users WHERE email = %s", (email,)):
        return api_error("Email is already registered.", 409)

    try:
        id_user = jalankan(
            "INSERT INTO users (username, email, password, role) "
            "VALUES (%s, %s, %s, 'customer')",
            (username, email, generate_password_hash(password)))
    except mysql.connector.IntegrityError:
        return api_error("Username or email is already registered.", 409)
    return jsonify({"user": {"id": id_user, "name": username,
                             "username": username, "role": "customer"}}), 201


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if login_terkunci(username):
        return api_error("Too many attempts. Please try again in a few minutes.", 429)

    user = ambil_satu("SELECT * FROM users WHERE username = %s", (username,))
    if user is None or not check_password_hash(user["password"], password):
        catat_gagal(username)
        return api_error("Invalid username or password.", 401)

    reset_gagal(username)
    session.clear()
    session["id_user"] = user["id_user"]
    session["username"] = user["username"]
    session["role"] = user["role"]
    return jsonify({"user": data_user(user)})


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


PESAN_RESET_GENERIK = ("If that email is registered, we have sent a password "
                       "reset link. Please check your email.")


@app.route("/api/forgot-password", methods=["POST"])
def api_forgot_password():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()

    # Respons selalu generik dan sama, baik email terdaftar maupun tidak,
    # supaya tidak membocorkan keberadaan akun (anti-enumeration).
    generik = ok_pesan(PESAN_RESET_GENERIK)
    if not email or len(email) > 100:
        return generik
    if reset_terlalu_sering(email):
        return generik
    catat_minta_reset(email)
    if EMAIL_MODE not in ("console", "smtp"):
        return generik

    user = ambil_satu("SELECT id_user FROM users WHERE email = %s", (email,))
    if user is None:
        return generik

    token = secrets.token_urlsafe(32)
    kadaluarsa = sekarang_utc() + timedelta(minutes=RESET_TOKEN_MENIT)
    with transaksi():
        # token lama yang belum dipakai dibatalkan dulu supaya hanya
        # token terbaru yang berlaku
        jalankan("UPDATE password_reset_tokens SET used_at = %s "
                 "WHERE id_user = %s AND used_at IS NULL",
                 (sekarang_utc(), user["id_user"]))
        jalankan("INSERT INTO password_reset_tokens "
                 "(id_user, token_hash, expires_at) VALUES (%s, %s, %s)",
                 (user["id_user"], hash_token(token), kadaluarsa))

    reset_url = f"{FRONTEND_URL}/reset-password?token={token}"
    try:
        kirim_email_reset(email, reset_url)
    except Exception:
        app.logger.exception("Password reset email delivery failed.")
    return generik


@app.route("/api/reset-password", methods=["POST"])
def api_reset_password():
    data = request.get_json(silent=True) or {}
    token = str(data.get("token", "")).strip()
    password = str(data.get("password", ""))

    if not 6 <= len(password) <= 128:
        return api_error("Password must be 6 to 128 characters.", 400)
    if not token:
        return api_error("This reset link is invalid or has expired. "
                         "Please request a new one.", 400)

    with transaksi():
        baris = ambil_satu(
            "SELECT * FROM password_reset_tokens WHERE token_hash = %s FOR UPDATE",
            (hash_token(token),))
        sekarang = sekarang_utc()
        if (baris is None or baris["used_at"] is not None
                or baris["expires_at"] is None or baris["expires_at"] <= sekarang):
            return api_error("This reset link is invalid or has expired. "
                             "Please request a new one.", 400)
        jalankan("UPDATE users SET password = %s WHERE id_user = %s",
                 (generate_password_hash(password), baris["id_user"]))
        # token ditandai terpakai hanya setelah password sukses diganti
        jalankan("UPDATE password_reset_tokens SET used_at = %s "
                 "WHERE id_token = %s AND used_at IS NULL",
                 (sekarang, baris["id_token"]))
    return ok_pesan("Your password has been reset. Please sign in with your new password.")


# ---------- data publik ----------

@app.route("/api/experiences")
def api_experiences():
    rows = ambil_semua("SELECT * FROM addons ORDER BY id_addon")
    hasil = []
    for a in rows:
        hasil.append({
            "id": a["id_addon"],
            "tab": a["nama_addon"],
            "title": a["nama_addon"],
            "image": None,
            "price": int(a["harga"]),
            "description": None,
            "available": a["status"].lower() == "tersedia",
        })
    return jsonify(hasil)


def cek_tanggal(tgl_masuk, tgl_keluar):
    """Hasilnya (masuk, keluar, jumlah_malam, pesan_error)."""
    try:
        masuk = datetime.strptime(str(tgl_masuk), "%Y-%m-%d").date()
        keluar = datetime.strptime(str(tgl_keluar), "%Y-%m-%d").date()
    except ValueError:
        return None, None, 0, "Dates must use the YYYY-MM-DD format."
    if masuk < date.today():
        return None, None, 0, "Check-in cannot be in the past."
    malam = (keluar - masuk).days
    if malam <= 0:
        return None, None, 0, "Check-out must be after check-in."
    if malam > MAKS_MALAM:
        return None, None, 0, f"Stays are limited to {MAKS_MALAM} nights."
    return masuk.isoformat(), keluar.isoformat(), malam, None


def cek_tamu(nilai):
    """Hasilnya (jumlah_tamu, pesan_error)."""
    tamu = ke_int(nilai)
    if tamu is None:
        return 0, "Guests must be a whole number."
    if not 1 <= tamu <= MAKS_TAMU:
        return 0, f"Guests must be between 1 and {MAKS_TAMU}."
    return tamu, None


def gabung_tipe(rows):
    """Kamar bertipe sama digabung jadi satu pilihan (harga termurah).
    rows harus berisi kolom: tipe_kamar, harga_per_malam, kapasitas, jumlah_kamar, available_stock (opsional).
    Mengembalikan list dict dengan field: id, name, price, capacity, totalStock, availableStock, soldOut.
    """
    tipe = {}
    for r in rows:
        tipe_kamar = r["tipe_kamar"]
        total_stock = int(r.get("jumlah_kamar", 0))
        available_stock = r.get("available_stock")
        if available_stock is None:
            available_stock = total_stock
        else:
            available_stock = int(available_stock)
        sold_out = available_stock <= 0

        if tipe_kamar not in tipe:
            tipe[tipe_kamar] = {
                "id": tipe_kamar,
                "name": tipe_kamar,
                "price": int(r["harga_per_malam"]),
                "capacity": r["kapasitas"],
                "totalStock": total_stock,
                "availableStock": available_stock,
                "soldOut": sold_out,
            }
        else:
            t = tipe[tipe_kamar]
            t["capacity"] = max(t["capacity"], r["kapasitas"])
            t["totalStock"] += total_stock
            t["availableStock"] += available_stock
            t["soldOut"] = t["availableStock"] <= 0
            # keep cheapest price
            if int(r["harga_per_malam"]) < t["price"]:
                t["price"] = int(r["harga_per_malam"])
    return sorted(tipe.values(), key=lambda t: (t["price"], t["name"]))


def alokasi_stok(rows, dipesan):
    """Allocate a type-level quantity across inventory rows without exceeding any row."""
    hasil = []
    sisa = dipesan
    for row in rows:
        tersedia = max(0, int(row["jumlah_kamar"]) - int(row["used_stock"]))
        qty = min(sisa, tersedia)
        if qty:
            hasil.append({
                "id_room": row["id_room"],
                "tipe_kamar": row["tipe_kamar"],
                "qty": qty,
                "price_per_night": int(row["harga_per_malam"]),
                "capacity": int(row["kapasitas"]),
            })
            sisa -= qty
        if not sisa:
            break
    return hasil if sisa == 0 else None


@app.route("/api/room-types")
def api_tipe_kamar():
    """Semua tipe kamar yang aktif (tanpa memperhatikan tanggal)."""
    rows = ambil_semua(
        "SELECT tipe_kamar, harga_per_malam, kapasitas, jumlah_kamar FROM rooms "
        "WHERE LOWER(status) = 'tersedia' ORDER BY harga_per_malam, id_room")
    return jsonify(gabung_tipe(rows))


@app.route("/api/rooms/availability")
def api_ketersediaan():
    masuk, keluar, _, error = cek_tanggal(
        request.args.get("check_in"), request.args.get("check_out"))
    if error:
        return api_error(error, 400)
    tamu, error = cek_tamu(request.args.get("guests"))
    if error:
        return api_error(error, 400)

    # Hitung ketersediaan per tipe kamar berdasarkan overlapping bookings
    # Active bookings: Menunggu Pembayaran, Menunggu Verifikasi, Lunas
    # Overlap: existing_checkin < requested_checkout AND existing_checkout > requested_checkin
    rows = ambil_semua(
        """
        SELECT
            r.tipe_kamar,
            r.harga_per_malam,
            r.kapasitas,
            r.jumlah_kamar,
            COALESCE(SUM(CASE WHEN b.id_booking IS NOT NULL THEN br.qty ELSE 0 END), 0) AS used_stock
        FROM rooms r
        LEFT JOIN booking_rooms br ON br.id_room = r.id_room
        LEFT JOIN bookings b ON b.id_booking = br.id_booking
            AND LOWER(b.status) IN ('menunggu pembayaran', 'menunggu verifikasi', 'lunas')
            AND b.tanggal_checkin < %s
            AND b.tanggal_checkout > %s
        WHERE LOWER(r.status) = 'tersedia'
        GROUP BY r.id_room, r.tipe_kamar, r.harga_per_malam, r.kapasitas, r.jumlah_kamar
        ORDER BY r.harga_per_malam, r.id_room
        """,
        (keluar, masuk))

    # Compute available stock
    for r in rows:
        r["available_stock"] = max(0, int(r["jumlah_kamar"]) - int(r["used_stock"]))

    return jsonify(gabung_tipe(rows))


# ---------- booking ----------

def buat_va():
    angka = "8077" + "".join(str(secrets.randbelow(10)) for _ in range(12))
    return " ".join(angka[i:i + 4] for i in range(0, 16, 4))


def buat_ref(id_booking):
    return f"BK{id_booking:04d}"


def baca_ref(ref):
    ref = str(ref).upper()
    if ref.startswith("BK") and ref[2:].isdigit():
        return int(ref[2:])
    return None


def ms_utc(waktu):
    """datetime UTC (tanpa zona) -> milidetik sejak epoch, atau None."""
    return calendar.timegm(waktu.timetuple()) * 1000 if waktu else None


def data_booking(b):
    # nama + harga addon (bukan cuma ID) supaya nota tetap lengkap
    # walau addon-nya nanti dihapus/dinonaktifkan admin
    addon = ambil_semua(
        "SELECT a.id_addon, a.nama_addon, a.harga FROM booking_addons ba "
        "JOIN addons a ON a.id_addon = ba.id_addon "
        "WHERE ba.id_booking = %s ORDER BY a.id_addon",
        (b["id_booking"],))

    # Get room selections from booking_rooms
    room_selections = ambil_semua(
        "SELECT br.tipe_kamar, br.qty, br.price_per_night, br.capacity_snapshot "
        "FROM booking_rooms br WHERE br.id_booking = %s ORDER BY br.id",
        (b["id_booking"],))

    status = b["status"].lower()

    # For backward compatibility: use first room for roomId/roomPricePerNight
    first_room = room_selections[0] if room_selections else {"tipe_kamar": b.get("tipe_kamar", ""), "price_per_night": b.get("harga_per_malam", 0)}

    return {
        "ref": buat_ref(b["id_booking"]),
        "status": STATUS_API.get(status, status),
        "roomId": first_room["tipe_kamar"],
        "roomPricePerNight": int(first_room["price_per_night"]),
        "roomSelections": [
            {"type": rs["tipe_kamar"], "qty": rs["qty"], "pricePerNight": int(rs["price_per_night"]), "capacity": rs["capacity_snapshot"]}
            for rs in room_selections
        ],
        "checkIn": str(b["tanggal_checkin"]),
        "checkOut": str(b["tanggal_checkout"]),
        "guests": b["jumlah_tamu"],
        "addons": [{"id": a["id_addon"], "title": a["nama_addon"],
                    "price": int(a["harga"])} for a in addon],
        "bank": b["bank"],
        "vaNumber": b["va_number"],
        "total": int(b["total_harga"]),
        "expiresAt": ms_utc(b["expires_at"]),
        "createdAt": ms_utc(b["created_at"]),
        "confirmedAt": ms_utc(b.get("confirmed_at")),
        "verifiedAt": ms_utc(b.get("verified_at")),
    }


SQL_BOOKING = ("SELECT b.* FROM bookings b ")


def booking_milik(ref):
    """Booking milik user yang login (admin boleh semua), kalau tidak ada None."""
    id_booking = baca_ref(ref)
    if id_booking is None:
        return None
    b = ambil_satu(SQL_BOOKING + "WHERE b.id_booking = %s", (id_booking,))
    if b is None:
        return None
    if session["role"] not in ("admin", "owner") and b["id_user"] != session["id_user"]:
        return None
    return b


@app.route("/api/bookings", methods=["GET"])
@api_harus_login
def api_daftar_booking():
    rows = ambil_semua(SQL_BOOKING + "WHERE b.id_user = %s "
                       "ORDER BY b.id_booking DESC", (session["id_user"],))
    return jsonify([data_booking(b) for b in rows])


@app.route("/api/bookings/<ref>", methods=["GET"])
@api_harus_login
def api_detail_booking(ref):
    b = booking_milik(ref)
    if b is None:
        return api_error("Booking not found.", 404)
    return jsonify(data_booking(b))


@app.route("/api/bookings", methods=["POST"])
@api_harus_login
def api_buat_booking():
    if session["role"] in ("admin", "owner"):
        return api_error("Admins cannot make bookings.", 403)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return api_error("Invalid request body.", 400)

    masuk, keluar, malam, error = cek_tanggal(
        data.get("checkIn"), data.get("checkOut"))
    if error:
        return api_error(error, 400)
    tamu, error = cek_tamu(data.get("guests"))
    if error:
        return api_error(error, 400)

    # Support both old format (roomId) and new format (roomSelections)
    room_selections = data.get("roomSelections")
    tipe = data.get("roomId")

    # Validate room selections
    if room_selections is not None:
        # New format: array of {type, qty}
        if not isinstance(room_selections, list) or len(room_selections) == 0:
            return api_error("Please choose at least one room.", 400)

        # Merge duplicate types and validate each
        merged = {}
        total_rooms = 0
        combined_capacity = 0
        for sel in room_selections:
            if not isinstance(sel, dict):
                return api_error("Invalid room selection format.", 400)
            rtype = sel.get("type")
            qty = ke_int(sel.get("qty"))
            if not isinstance(rtype, str) or not rtype:
                return api_error("Room type is required.", 400)
            if qty is None or qty <= 0:
                return api_error("Room quantity must be a positive integer.", 400)
            if rtype in merged:
                merged[rtype] += qty
            else:
                merged[rtype] = qty
            total_rooms += qty

        if total_rooms == 0:
            return api_error("Please choose at least one room.", 400)

        room_selections = [{"type": t, "qty": q} for t, q in merged.items()]

    elif tipe is not None:
        # Old format: single roomId
        if not isinstance(tipe, str) or not tipe:
            return api_error("Please choose a room.", 400)
        room_selections = [{"type": tipe, "qty": 1}]

    else:
        return api_error("Please choose a room.", 400)

    room_selections.sort(key=lambda selection: selection["type"].casefold())

    if data.get("bank") not in BANK:
        return api_error("Please choose a valid bank.", 400)

    # harga add-on diambil dari database, total dari frontend tidak dipakai
    daftar = data.get("addonIds", [])
    if not isinstance(daftar, list):
        return api_error("Invalid experiences.", 400)
    id_addon = set()
    for i in daftar:
        angka = ke_int(i)
        if angka is None:
            return api_error("Invalid experiences.", 400)
        id_addon.add(angka)
    id_addon = sorted(id_addon)

    harga_addon = 0
    if id_addon:
        marks = ",".join(["%s"] * len(id_addon))
        rows = ambil_semua(
            f"SELECT harga, status FROM addons WHERE id_addon IN ({marks})",
            tuple(id_addon))
        if len(rows) != len(id_addon):
            return api_error("One of the experiences does not exist.", 400)
        for r in rows:
            if r["status"].lower() != "tersedia":
                return api_error("One of the experiences is no longer available.", 409)
            harga_addon += int(r["harga"])

    # transaksi + FOR UPDATE untuk locking room rows
    batas = sekarang_utc() + timedelta(hours=BATAS_BAYAR_JAM)
    with transaksi():
        # Lock all relevant room rows and validate availability
        room_details = []
        total_room_price = 0
        combined_capacity = 0

        for sel in room_selections:
            rtype = sel["type"]
            qty = sel["qty"]

            # Lock room rows FOR UPDATE
            rows = ambil_semua(
                """
                SELECT r.id_room, r.tipe_kamar, r.harga_per_malam, r.kapasitas, r.jumlah_kamar,
                       COALESCE(SUM(CASE WHEN b.id_booking IS NOT NULL THEN br.qty ELSE 0 END), 0) AS used_stock
                FROM rooms r
                LEFT JOIN booking_rooms br ON br.id_room = r.id_room
                LEFT JOIN bookings b ON b.id_booking = br.id_booking
                    AND LOWER(b.status) IN ('menunggu pembayaran', 'menunggu verifikasi', 'lunas')
                    AND b.tanggal_checkin < %s
                    AND b.tanggal_checkout > %s
                WHERE r.tipe_kamar = %s AND LOWER(r.status) = 'tersedia'
                GROUP BY r.id_room, r.tipe_kamar, r.harga_per_malam, r.kapasitas, r.jumlah_kamar
                ORDER BY r.harga_per_malam, r.id_room FOR UPDATE
                """,
                (keluar, masuk, rtype))

            if not rows:
                return api_error(f"Room type '{rtype}' is not available.", 409)

            available_stock = sum(
                max(0, int(r["jumlah_kamar"]) - int(r["used_stock"])) for r in rows)

            if qty > available_stock:
                return api_error(
                    f"Only {available_stock} room(s) available for '{rtype}' on selected dates.", 409)

            allocations = alokasi_stok(rows, qty)
            for allocation in allocations:
                room_details.append(allocation)
                total_room_price += allocation["qty"] * allocation["price_per_night"]
                combined_capacity += allocation["qty"] * allocation["capacity"]

        # Validate total guests vs combined capacity
        if tamu > combined_capacity:
            return api_error(
                f"Total guests ({tamu}) exceeds combined capacity ({combined_capacity}) of selected rooms.", 400)

        total = malam * total_room_price + harga_addon

        # Insert booking header
        id_booking = jalankan(
            "INSERT INTO bookings (id_user, id_room, tanggal_checkin, "
            "tanggal_checkout, jumlah_tamu, total_harga, status, bank, "
            "va_number, expires_at, confirmed_at, verified_at) "
            "VALUES (%s, %s, %s, %s, %s, %s, 'Menunggu Pembayaran', %s, %s, %s, NULL, NULL)",
            (session["id_user"], room_details[0]["id_room"], masuk, keluar, tamu,
             total, data["bank"], buat_va(), batas))

        # Insert booking_rooms detail rows
        for rd in room_details:
            jalankan(
                "INSERT INTO booking_rooms (id_booking, id_room, tipe_kamar, qty, "
                "price_per_night, capacity_snapshot) "
                "VALUES (%s, %s, %s, %s, %s, %s)",
                (id_booking, rd["id_room"], rd["tipe_kamar"], rd["qty"],
                 rd["price_per_night"], rd["capacity"]))

        # Insert addons
        for i in id_addon:
            jalankan("INSERT INTO booking_addons (id_booking, id_addon) "
                     "VALUES (%s, %s)", (id_booking, i))

    b = ambil_satu(SQL_BOOKING + "WHERE b.id_booking = %s", (id_booking,))
    return jsonify(data_booking(b)), 201


@app.route("/api/bookings/<ref>/pay", methods=["PATCH"])
@api_harus_login
def api_bayar(ref):
    """User confirms they have transferred payment.
    Changes status from 'Menunggu Pembayaran' to 'Menunggu Verifikasi'.
    Does NOT set to 'Lunas' - admin must verify."""
    if session["role"] in ("admin", "owner"):
        return api_error("Admins cannot confirm payments.", 403)
    b = booking_milik(ref)
    if b is None:
        return api_error("Booking not found.", 404)
    kode = buat_ref(b["id_booking"])

    status = b["status"].lower()
    if status == "lunas":
        return jsonify({"ref": kode, "status": "paid"})
    if status == "menunggu verifikasi":
        return jsonify({"ref": kode, "status": "pending_verification"})
    if status == "batal":
        return api_error("This booking was cancelled or has expired.", 409)
    if status == "kedaluwarsa":
        return api_error("This booking has expired.", 409)
    if b["expires_at"] and b["expires_at"] < sekarang_utc():
        return api_error("This booking has expired.", 409)
    if status != "menunggu pembayaran":
        return api_error("This booking cannot be confirmed.", 409)

    # User confirms transfer - status becomes Menunggu Verifikasi
    # confirmed_at is set to now
    jalankan("UPDATE bookings SET status = 'Menunggu Verifikasi', confirmed_at = %s "
             "WHERE id_booking = %s AND LOWER(status) = 'menunggu pembayaran'",
             (sekarang_utc(), b["id_booking"]))
    return jsonify({"ref": kode, "status": "pending_verification"})


@app.route("/api/bookings/<ref>/cancel", methods=["PATCH"])
@api_harus_login
def api_batal(ref):
    b = booking_milik(ref)
    if b is None:
        return api_error("Booking not found.", 404)
    kode = buat_ref(b["id_booking"])

    admin = session["role"] in ("admin", "owner")
    status = b["status"].lower()
    if status == "batal":
        return api_error("This booking is already cancelled.", 409)
    if status == "kedaluwarsa":
        return api_error("This booking has expired.", 409)
    if status == "lunas" and not admin:
        return api_error("Paid bookings can only be cancelled by an admin.", 403)
    # Admin can cancel any status except already cancelled/expired
    # Customer can cancel Menunggu Pembayaran, Menunggu Verifikasi
    if not admin and status not in ("menunggu pembayaran", "menunggu verifikasi"):
        return api_error("This booking cannot be cancelled.", 403)

    jalankan("UPDATE bookings SET status = 'batal' WHERE id_booking = %s",
             (b["id_booking"],))
    return jsonify({"ref": kode, "status": "cancelled"})


# ---------- API admin ----------

def ok_pesan(pesan, kode=200):
    return jsonify({"message": pesan}), kode


@app.route("/api/admin/data")
@api_harus_admin
def api_admin_data():
    rooms = ambil_semua(
        "SELECT r.id_room, r.tipe_kamar, r.harga_per_malam, r.kapasitas, r.status, r.jumlah_kamar, "
        "(SELECT COUNT(*) FROM bookings b WHERE b.id_room = r.id_room) AS n "
        "FROM rooms r ORDER BY r.id_room")
    users = ambil_semua(
        "SELECT u.id_user, u.username, u.email, u.role, "
        "(SELECT COUNT(*) FROM bookings b WHERE b.id_user = u.id_user) AS n "
        "FROM users u ORDER BY u.id_user")
    addons = ambil_semua(
        "SELECT a.id_addon, a.nama_addon, a.harga, a.status, "
        "(SELECT COUNT(*) FROM booking_addons x WHERE x.id_addon = a.id_addon) AS n "
        "FROM addons a ORDER BY a.id_addon")
    bookings = ambil_semua(
        "SELECT b.*, u.username FROM bookings b "
        "JOIN users u ON u.id_user = b.id_user "
        "ORDER BY b.id_booking DESC")

    # Get room selections for each booking from booking_rooms
    booking_rooms_map = {}
    for br in ambil_semua("SELECT id_booking, tipe_kamar, qty FROM booking_rooms ORDER BY id_booking, id"):
        booking_rooms_map.setdefault(br["id_booking"], []).append({"type": br["tipe_kamar"], "qty": br["qty"]})

    nama_addon = {}
    for x in ambil_semua(
            "SELECT ba.id_booking, a.nama_addon FROM booking_addons ba "
            "JOIN addons a ON a.id_addon = ba.id_addon ORDER BY a.id_addon"):
        nama_addon.setdefault(x["id_booking"], []).append(x["nama_addon"])

    def status_kamar_api(s):
        return STATUS_KAMAR_API.get(s.lower(), "unavailable")

    return jsonify({
        "rooms": [{"id": r["id_room"], "type": r["tipe_kamar"],
                   "price": int(r["harga_per_malam"]),
                   "capacity": r["kapasitas"],
                   "totalStock": int(r["jumlah_kamar"]),
                   "status": status_kamar_api(r["status"]),
                   "bookingCount": r["n"]} for r in rooms],
        "users": [{"id": u["id_user"], "username": u["username"],
                   "email": u["email"], "role": u["role"],
                   "bookingCount": u["n"]} for u in users],
        "addons": [{"id": a["id_addon"], "name": a["nama_addon"],
                    "price": int(a["harga"]),
                    "status": status_kamar_api(a["status"]),
                    "usedCount": a["n"]} for a in addons],
        "bookings": [{
            "id": b["id_booking"],
            "ref": buat_ref(b["id_booking"]),
            "username": b["username"],
            "roomSelections": booking_rooms_map.get(b["id_booking"], []),
            "checkIn": str(b["tanggal_checkin"]),
            "checkOut": str(b["tanggal_checkout"]),
            "guests": b["jumlah_tamu"],
            "total": int(b["total_harga"]),
            "status": STATUS_API.get(b["status"].lower(), b["status"].lower()),
            "bank": b["bank"],
            "vaNumber": b["va_number"],
            "expiresAt": ms_utc(b["expires_at"]),
            "createdAt": ms_utc(b["created_at"]),
            "confirmedAt": ms_utc(b.get("confirmed_at")),
            "verifiedAt": ms_utc(b.get("verified_at")),
            "addons": nama_addon.get(b["id_booking"], []),
        } for b in bookings],
    })


def body_json():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


@app.route("/api/admin/rooms", methods=["POST"])
@api_harus_admin
def api_admin_tambah_kamar():
    data = body_json()
    tipe = str(data.get("type", "")).strip()
    harga = ke_int(data.get("price"))
    kapasitas = ke_int(data.get("capacity"))
    jumlah_kamar = ke_int(data.get("totalStock"))

    if (not tipe or len(tipe) > 50 or harga is None or harga <= 0
            or kapasitas is None or not 1 <= kapasitas <= MAKS_TAMU
            or jumlah_kamar is None or jumlah_kamar < 0):
        return api_error("Room data is not valid.", 400)

    jalankan("INSERT INTO rooms (tipe_kamar, harga_per_malam, kapasitas, status, jumlah_kamar) "
             "VALUES (%s, %s, %s, 'Tersedia', %s)", (tipe, harga, kapasitas, jumlah_kamar))
    return ok_pesan("Room added.", 201)


@app.route("/api/admin/rooms/<int:id_room>/status", methods=["POST"])
@api_harus_admin
def api_admin_status_kamar(id_room):
    baru = STATUS_KAMAR_DB.get(body_json().get("status"))
    if baru is None:
        return api_error("Status must be available or unavailable.", 400)
    if ambil_satu("SELECT 1 AS x FROM rooms WHERE id_room = %s", (id_room,)) is None:
        return api_error("Room not found.", 404)
    jalankan("UPDATE rooms SET status = %s WHERE id_room = %s", (baru, id_room))
    return ok_pesan("Room status updated.")


@app.route("/api/admin/rooms/<int:id_room>/delete", methods=["POST"])
@api_harus_admin
def api_admin_hapus_kamar(id_room):
    if ambil_satu("SELECT 1 AS x FROM rooms WHERE id_room = %s", (id_room,)) is None:
        return api_error("Room not found.", 404)
    pakai = ambil_satu("SELECT COUNT(*) AS n FROM bookings WHERE id_room = %s",
                       (id_room,))
    if pakai["n"] > 0:
        return api_error("This room has booking history. Deactivate it instead.", 400)
    jalankan("DELETE FROM rooms WHERE id_room = %s", (id_room,))
    return ok_pesan("Room deleted.")


@app.route("/api/admin/users/<int:id_user>/delete", methods=["POST"])
@api_harus_admin
def api_admin_hapus_user(id_user):
    if id_user == session["id_user"]:
        return api_error("You can't delete your own account.", 400)
    target = ambil_satu("SELECT role FROM users WHERE id_user = %s", (id_user,))
    if target is None:
        return api_error("User not found.", 404)
    if target["role"] == "owner":
        return api_error("Owner accounts cannot be deleted.", 403)
    pakai = ambil_satu("SELECT COUNT(*) AS n FROM bookings WHERE id_user = %s",
                       (id_user,))
    if pakai["n"] > 0:
        return api_error("This user has booking history and can't be deleted.", 400)
    jalankan("DELETE FROM users WHERE id_user = %s", (id_user,))
    return ok_pesan("User deleted.")


@app.route("/api/admin/users/<int:id_user>/role", methods=["PUT"])
@api_harus_owner
def api_admin_update_user_role(id_user):
    """Owner only: change a user's role to 'admin' or 'customer'."""
    if id_user == session["id_user"]:
        return api_error("You cannot change your own role.", 400)
    data = body_json()
    new_role = str(data.get("role", "")).strip().lower()
    if new_role not in ("admin", "customer"):
        return api_error("Role must be 'admin' or 'customer'.", 400)
    target = ambil_satu("SELECT role FROM users WHERE id_user = %s", (id_user,))
    if target is None:
        return api_error("User not found.", 404)
    if target["role"] == "owner":
        return api_error("Cannot change role of an Owner account.", 403)
    if target["role"] == new_role:
        return ok_pesan(f"User already has role '{new_role}'.")
    jalankan("UPDATE users SET role = %s WHERE id_user = %s", (new_role, id_user))
    return ok_pesan(f"User role updated to {new_role}.")


@app.route("/api/admin/bookings/<int:id_booking>/cancel", methods=["POST"])
@api_harus_admin
def api_admin_batal_booking(id_booking):
    b = ambil_satu("SELECT status FROM bookings WHERE id_booking = %s",
                   (id_booking,))
    if b is None:
        return api_error("Booking not found.", 404)
    if b["status"].lower() == "batal":
        return api_error("This booking is already cancelled.", 400)
    jalankan("UPDATE bookings SET status = 'batal' WHERE id_booking = %s",
             (id_booking,))
    return ok_pesan("Booking cancelled.")


@app.route("/api/admin/bookings/<int:id_booking>/verify", methods=["POST"])
@api_harus_admin
def api_admin_verify_booking(id_booking):
    """Admin approves payment verification: Menunggu Verifikasi -> Lunas."""
    b = ambil_satu("SELECT status FROM bookings WHERE id_booking = %s",
                   (id_booking,))
    if b is None:
        return api_error("Booking not found.", 404)
    status = b["status"].lower()
    if status != "menunggu verifikasi":
        return api_error("Only bookings in 'Menunggu Verifikasi' can be verified.", 409)

    jalankan("UPDATE bookings SET status = 'Lunas', verified_at = %s WHERE id_booking = %s",
             (sekarang_utc(), id_booking))
    return ok_pesan("Booking verified and marked as paid.")


@app.route("/api/admin/bookings/<int:id_booking>/reject", methods=["POST"])
@api_harus_admin
def api_admin_reject_booking(id_booking):
    """Admin rejects payment verification: Menunggu Verifikasi -> Batal."""
    b = ambil_satu("SELECT status FROM bookings WHERE id_booking = %s",
                   (id_booking,))
    if b is None:
        return api_error("Booking not found.", 404)
    status = b["status"].lower()
    if status != "menunggu verifikasi":
        return api_error("Only bookings in 'Menunggu Verifikasi' can be rejected.", 409)

    jalankan("UPDATE bookings SET status = 'batal' WHERE id_booking = %s",
             (id_booking,))
    return ok_pesan("Booking rejected and cancelled.")


@app.route("/api/admin/addons", methods=["POST"])
@api_harus_admin
def api_admin_tambah_addon():
    data = body_json()
    nama = str(data.get("name", "")).strip()
    harga = ke_int(data.get("price"))
    if not nama or len(nama) > 100 or harga is None or harga <= 0:
        return api_error("Add-on data is not valid.", 400)
    jalankan("INSERT INTO addons (nama_addon, harga) VALUES (%s, %s)",
             (nama, harga))
    return ok_pesan("Add-on added.", 201)


@app.route("/api/admin/addons/<int:id_addon>/status", methods=["POST"])
@api_harus_admin
def api_admin_status_addon(id_addon):
    baru = STATUS_KAMAR_DB.get(body_json().get("status"))
    if baru is None:
        return api_error("Status must be available or unavailable.", 400)
    if ambil_satu("SELECT 1 AS x FROM addons WHERE id_addon = %s", (id_addon,)) is None:
        return api_error("Add-on not found.", 404)
    jalankan("UPDATE addons SET status = %s WHERE id_addon = %s", (baru, id_addon))
    return ok_pesan("Add-on status updated.")


@app.route("/api/admin/addons/<int:id_addon>/delete", methods=["POST"])
@api_harus_admin
def api_admin_hapus_addon(id_addon):
    if ambil_satu("SELECT 1 AS x FROM addons WHERE id_addon = %s", (id_addon,)) is None:
        return api_error("Add-on not found.", 404)
    pakai = ambil_satu("SELECT COUNT(*) AS n FROM booking_addons WHERE id_addon = %s",
                       (id_addon,))
    if pakai["n"] > 0:
        return api_error("This add-on is used in a booking. Deactivate it instead.", 400)
    jalankan("DELETE FROM addons WHERE id_addon = %s", (id_addon,))
    return ok_pesan("Add-on deleted.")


# =====================================================================
# API Reviews (Guest Reviews & Ratings)
# =====================================================================

OVERALL_SQL = "(service_rating + cleanliness_rating + amenities_rating + value_rating + COALESCE(dining_rating, 0)) / (4 + (dining_rating IS NOT NULL))"

def data_review(r):
    """Format review data for API response."""
    vals = [r["service_rating"], r["cleanliness_rating"], r["amenities_rating"], r["value_rating"]]
    if r["dining_rating"] is not None:
        vals.append(r["dining_rating"])
    overall = sum(vals) / len(vals)
    dining = r["dining_rating"]
    return {
        "id": r["id_review"],
        "bookingId": r["id_booking"],
        "userId": r["id_user"],
        "username": r["username"],
        "ratings": {
            "service": r["service_rating"],
            "cleanliness": r["cleanliness_rating"],
            "dining": dining,
            "amenities": r["amenities_rating"],
            "value": r["value_rating"],
        },
        "overall": round(overall, 1),
        "comment": r["komentar"],
        "adminReply": r.get("admin_reply"),
        "createdAt": r["created_at"].isoformat() if r["created_at"] else None,
        "updatedAt": r["updated_at"].isoformat() if r["updated_at"] else None,
    }


@app.route("/api/reviews", methods=["GET"])
def api_daftar_review():
    """Public: list reviews with pagination, filter, sort."""
    # Params
    try:
        page = max(1, int(request.args.get("page", 1)))
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        return api_error("Invalid pagination parameters.", 400)

    rating_filter = request.args.get("rating")
    sort = request.args.get("sort", "newest")  # newest, highest, lowest

    # Only reviews currently displayed by an admin count as public.
    where = ["r.visible = 1"]
    params = []

    if rating_filter and rating_filter.isdigit():
        rf = int(rating_filter)
        if 1 <= rf <= 5:
            where.append(f"FLOOR({OVERALL_SQL}) = %s")
            params.append(rf)

    where_sql = "WHERE " + " AND ".join(where)

    # Sort
    order_map = {
        "newest": "r.created_at DESC",
        "highest": "(r.service_rating + r.cleanliness_rating + r.amenities_rating + r.value_rating + COALESCE(r.dining_rating, 0)) / (4 + (r.dining_rating IS NOT NULL)) DESC, r.created_at DESC",
        "lowest": "(r.service_rating + r.cleanliness_rating + r.amenities_rating + r.value_rating + COALESCE(r.dining_rating, 0)) / (4 + (r.dining_rating IS NOT NULL)) ASC, r.created_at DESC",
    }
    order_sql = order_map.get(sort, order_map["newest"])

    # Count total
    count_sql = f"SELECT COUNT(*) AS n FROM reviews r {where_sql}"
    total = ambil_satu(count_sql, tuple(params))["n"]

    # Fetch reviews
    offset = (page - 1) * per_page
    fetch_sql = f"""
        SELECT r.*, u.username
        FROM reviews r
        JOIN users u ON u.id_user = r.id_user
        {where_sql}
        ORDER BY {order_sql}
        LIMIT %s OFFSET %s
    """
    params_ext = tuple(params) + (per_page, offset)
    rows = ambil_semua(fetch_sql, params_ext)

    return jsonify({
        "reviews": [data_review(r) for r in rows],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": (total + per_page - 1) // per_page,
        },
    })


@app.route("/api/reviews/summary", methods=["GET"])
def api_review_summary():
    """Public summary keeps every submitted rating, including hidden reviews."""
    stats = ambil_satu(f"""
        SELECT
            COUNT(*) AS total_reviews,
            AVG(service_rating) AS avg_service,
            AVG(cleanliness_rating) AS avg_cleanliness,
            AVG(amenities_rating) AS avg_amenities,
            AVG(value_rating) AS avg_value,
            AVG(dining_rating) AS avg_dining,
            AVG({OVERALL_SQL}) AS avg_overall
        FROM reviews
    """)

    # Hidden comments stay private, but their scores remain in the rating history.
    dist_rows = ambil_semua(f"""
        SELECT
            FLOOR({OVERALL_SQL}) AS star,
            COUNT(*) AS count
        FROM reviews
        GROUP BY star
        ORDER BY star
    """)
    distribution = {str(i): 0 for i in range(1, 6)}
    for d in dist_rows:
        star = d["star"]
        if star is not None and 1 <= star <= 5:
            distribution[str(star)] = d["count"]

    return jsonify({
        "totalReviews": stats["total_reviews"] or 0,
        "overallRating": round(float(stats["avg_overall"] or 0), 1),
        "categoryAverages": {
            "service": round(float(stats["avg_service"] or 0), 1),
            "cleanliness": round(float(stats["avg_cleanliness"] or 0), 1),
            "dining": round(float(stats["avg_dining"]), 1) if stats["avg_dining"] else None,
            "amenities": round(float(stats["avg_amenities"] or 0), 1),
            "value": round(float(stats["avg_value"] or 0), 1),
        },
        "starDistribution": distribution,
    })


@app.route("/api/reviews/eligible-bookings", methods=["GET"])
@api_harus_login
def api_eligible_bookings():
    rows = ambil_semua("""
        SELECT b.id_booking, b.tanggal_checkin, b.tanggal_checkout, b.status, r.tipe_kamar
        FROM bookings b
        JOIN rooms r ON r.id_room = b.id_room
        WHERE b.id_user = %s
          AND LOWER(b.status) = 'lunas'
          AND b.tanggal_checkout < %s
        ORDER BY b.tanggal_checkout DESC
    """, (session["id_user"], date.today().isoformat()))

    eligible = []
    for row in rows:
        review_row = ambil_satu("""
            SELECT r.*, u.username FROM reviews r
            JOIN users u ON u.id_user = r.id_user
            WHERE r.id_booking = %s
        """, (row["id_booking"],))
        eligible.append({
            "ref": buat_ref(row["id_booking"]),
            "bookingId": row["id_booking"],
            "roomType": row["tipe_kamar"],
            "checkIn": str(row["tanggal_checkin"]),
            "checkOut": str(row["tanggal_checkout"]),
            "hasReview": review_row is not None,
            "review": data_review(review_row) if review_row else None,
        })

    return jsonify(eligible)   # bare array, bukan {"eligible": eligible}


@app.route("/api/reviews", methods=["POST"])
@api_harus_login
def api_buat_review():
    """Create review for eligible booking."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return api_error("Invalid request body.", 400)

    id_booking = ke_int(data.get("bookingId"))
    if id_booking is None:
        return api_error("bookingId is required.", 400)

    # Validate ratings
    required_fields = ["service", "cleanliness", "dining", "amenities", "value"]
    ratings = {}
    for field in required_fields:
        val = ke_int(data.get(field))
        if val is None or not 1 <= val <= 5:
            return api_error(f"Rating '{field}' must be 1-5.", 400)
        ratings[field] = val
    dining = ratings["dining"]

    komentar = str(data.get("comment", "")).strip()
    if not komentar:
        return api_error("Comment is required.", 400)

    # Check booking eligibility
    booking = ambil_satu("""
        SELECT b.id_booking, b.id_user, b.status, b.tanggal_checkout
        FROM bookings b
        WHERE b.id_booking = %s
    """, (id_booking,))

    if booking is None:
        return api_error("Booking not found.", 404)

    if booking["id_user"] != session["id_user"]:
        return api_error("Not your booking.", 403)

    if booking["status"].lower() != "lunas":
        return api_error("Booking must be paid to leave a review.", 400)

    if booking["tanggal_checkout"] >= date.today():
        return api_error("Checkout must be in the past to leave a review.", 400)

    # Check no existing review
    existing = ambil_satu("SELECT id_review FROM reviews WHERE id_booking = %s", (id_booking,))
    if existing:
        return api_error("This booking already has a review.", 409)

    # Create review
    id_review = jalankan("""
        INSERT INTO reviews (id_booking, id_user, service_rating, cleanliness_rating,
                             dining_rating, amenities_rating, value_rating, komentar)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """, (id_booking, session["id_user"],
          ratings["service"], ratings["cleanliness"],
          dining, ratings["amenities"], ratings["value"], komentar))

    review = ambil_satu("""
        SELECT r.*, u.username FROM reviews r JOIN users u ON u.id_user = r.id_user
        WHERE r.id_review = %s
    """, (id_review,))

    return jsonify(data_review(review)), 201


@app.route("/api/reviews/<int:id_review>", methods=["PUT"])
@api_harus_login
def api_edit_review(id_review):
    """Edit own review."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return api_error("Invalid request body.", 400)

    review = ambil_satu("SELECT * FROM reviews WHERE id_review = %s", (id_review,))
    if review is None:
        return api_error("Review not found.", 404)

    if review["id_user"] != session["id_user"]:
        return api_error("Not your review.", 403)

    # Validate ratings (all optional for edit)
    updates = []
    params = []

    for field, db_field in [
        ("service", "service_rating"),
        ("cleanliness", "cleanliness_rating"),
        ("amenities", "amenities_rating"),
        ("value", "value_rating"),
    ]:
        val = ke_int(data.get(field))
        if val is not None:
            if not 1 <= val <= 5:
                return api_error(f"Rating '{field}' must be 1-5.", 400)
            updates.append(f"{db_field} = %s")
            params.append(val)

    dining = ke_int(data.get("dining"))
    if dining is not None:
        if not 1 <= dining <= 5:
            return api_error("Rating 'dining' must be 1-5.", 400)
        updates.append("dining_rating = %s")
        params.append(dining)

    komentar = data.get("comment")
    if komentar is not None:
        komentar = str(komentar).strip()
        if not komentar:
            return api_error("Comment cannot be empty.", 400)
        updates.append("komentar = %s")
        params.append(komentar)

    if not updates:
        return api_error("Nothing to update.", 400)

    new_ratings = {
        "service_rating": review["service_rating"],
        "cleanliness_rating": review["cleanliness_rating"],
        "amenities_rating": review["amenities_rating"],
        "value_rating": review["value_rating"],
        "dining_rating": review["dining_rating"],
    }
    for field in ("service", "cleanliness", "amenities", "value", "dining"):
        value = ke_int(data.get(field))
        if field in data and value is not None:
            db_field = "dining_rating" if field == "dining" else f"{field}_rating"
            new_ratings[db_field] = value
    overall = sum(v for v in new_ratings.values() if v is not None) / sum(
        v is not None for v in new_ratings.values())
    updates.append("visible = %s")
    params.append(1 if overall >= 3 else 0)
    params.append(id_review)
    jalankan(f"UPDATE reviews SET {', '.join(updates)} WHERE id_review = %s", tuple(params))

    updated = ambil_satu("""
        SELECT r.*, u.username FROM reviews r JOIN users u ON u.id_user = r.id_user
        WHERE r.id_review = %s
    """, (id_review,))

    return jsonify(data_review(updated))


@app.route("/api/reviews/<int:id_review>", methods=["DELETE"])
@api_harus_login
def api_hapus_review(id_review):
    """Delete own review."""
    review = ambil_satu("SELECT * FROM reviews WHERE id_review = %s", (id_review,))
    if review is None:
        return api_error("Review not found.", 404)

    if review["id_user"] != session["id_user"]:
        return api_error("Not your review.", 403)

    jalankan("DELETE FROM reviews WHERE id_review = %s", (id_review,))
    return ok_pesan("Review deleted.")


# =====================================================================
# API Admin/Owner Reviews (Ratings Dashboard)
# =====================================================================

def data_review_admin(r):
    """Format review data for admin API response - includes moderation fields."""
    base = data_review(r)
    base["visible"] = bool(r["visible"])
    base["adminReply"] = r.get("admin_reply")
    return base


@app.route("/api/admin/reviews", methods=["GET"])
@api_harus_admin
def api_admin_reviews():
    """Admin/Owner: list all reviews with visibility, pagination, filter."""
    try:
        page = max(1, int(request.args.get("page", 1)))
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        return api_error("Invalid pagination parameters.", 400)

    visibility = request.args.get("visibility", "all")  # all, visible, hidden
    sort = request.args.get("sort", "newest")  # newest, highest, lowest

    # Build WHERE for explicit admin visibility filter
    where = []
    params = []

    if visibility == "visible":
        where.append("r.visible = 1")
    elif visibility == "hidden":
        where.append("r.visible = 0")

    where_sql = "WHERE " + " AND ".join(where) if where else ""

    # Sort
    order_map = {
        "newest": "r.created_at DESC",
        "highest": f"({OVERALL_SQL}) DESC, r.created_at DESC",
        "lowest": f"({OVERALL_SQL}) ASC, r.created_at DESC",
    }
    order_sql = order_map.get(sort, order_map["newest"])

    # Count total
    count_sql = f"SELECT COUNT(*) AS n FROM reviews r {where_sql}"
    total = ambil_satu(count_sql, tuple(params))["n"]

    # Global counts for summary cards
    all_total = ambil_satu("SELECT COUNT(*) AS n FROM reviews")["n"]
    visible_total = ambil_satu("SELECT COUNT(*) AS n FROM reviews WHERE visible = 1")["n"]
    hidden_total = all_total - visible_total

    # Fetch reviews
    offset = (page - 1) * per_page
    fetch_sql = f"""
        SELECT r.*, u.username
        FROM reviews r
        JOIN users u ON u.id_user = r.id_user
        {where_sql}
        ORDER BY {order_sql}
        LIMIT %s OFFSET %s
    """
    params_ext = tuple(params) + (per_page, offset)
    rows = ambil_semua(fetch_sql, params_ext)

    return jsonify({
        "reviews": [data_review_admin(r) for r in rows],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": (total + per_page - 1) // per_page,
        },
        "counts": {
            "total": all_total,
            "visible": visible_total,
            "hidden": hidden_total,
        },
    })


@app.route("/api/admin/reviews/<int:id_review>", methods=["PUT"])
@api_harus_admin
def api_admin_update_review(id_review):
    data = body_json()
    review = ambil_satu("SELECT id_review FROM reviews WHERE id_review = %s", (id_review,))
    if review is None:
        return api_error("Review not found.", 404)

    updates = []
    params = []
    if "visible" in data:
        if not isinstance(data["visible"], bool):
            return api_error("Visibility must be true or false.", 400)
        updates.append("visible = %s")
        params.append(1 if data["visible"] else 0)
    if "adminReply" in data:
        reply = data["adminReply"]
        if reply is not None and not isinstance(reply, str):
            return api_error("Reply must be text.", 400)
        reply = (reply or "").strip()
        if len(reply) > 2000:
            return api_error("Reply cannot exceed 2000 characters.", 400)
        updates.append("admin_reply = %s")
        params.append(reply or None)
    if not updates:
        return api_error("Nothing to update.", 400)

    params.append(id_review)
    jalankan(f"UPDATE reviews SET {', '.join(updates)} WHERE id_review = %s", tuple(params))
    return ok_pesan("Review updated.")


if __name__ == "__main__":
  app.run(debug=True)