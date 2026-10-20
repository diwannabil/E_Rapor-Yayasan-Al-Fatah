
# Plan: Website Sistem Back-Up Rapor — Yayasan Pesantren Al-Fatah

Aplikasi berbasis web full-stack untuk mengelola data akademik dan rapor siswa, dengan 3 role (Admin, Guru, Wali Murid), sesuai SKPL/DPPL. Backend pakai **Lovable Cloud** (Postgres + Auth + Storage).

## 1. Role & Hak Akses

| Role | Bisa apa |
|---|---|
| **Admin** | Kelola pengguna, kelola data akademik (siswa, guru, kelas, mapel, tahun ajaran, semester), lihat rekap nilai, cetak rapor, backup & restore |
| **Guru** | Lihat siswa di kelasnya, input/edit nilai sesuai mapel yang diampu |
| **Wali Murid** | Lihat rapor anaknya, unduh PDF, lihat grafik perkembangan nilai |

Auth pakai email + password (Lovable Cloud). Role disimpan di tabel `user_roles` terpisah (anti privilege-escalation).

## 2. Skema Database (Supabase / Lovable Cloud)

```text
profiles(id PK→auth.users, nama, email, no_hp, foto_url, created_at)
user_roles(id, user_id FK, role: admin|guru|wali_murid)   -- enum app_role
tahun_ajaran(id, nama, aktif)                              -- "2024/2025"
semester(id, tahun_ajaran_id, nama: Ganjil|Genap, aktif)
kelas(id, nama, tingkat, tahun_ajaran_id, wali_kelas_id→profiles)
mata_pelajaran(id, kode, nama, kkm)
siswa(id, nisn, nama, jk, ttl, alamat, kelas_id, wali_user_id→profiles, foto_url)
guru(id, profiles_id, nip, mapel_ids[])                    -- guru ke mapel (M:N via tabel pivot)
guru_mapel(guru_id, mapel_id, kelas_id)                    -- guru mengajar mapel di kelas
nilai(id, siswa_id, mapel_id, semester_id, nilai_tugas, nilai_uts, nilai_uas, nilai_akhir, predikat, catatan, guru_id, updated_at)
rapor(id, siswa_id, semester_id, file_url, dicetak_at, dicetak_oleh)
backup_log(id, nama_file, ukuran, dibuat_oleh, dibuat_at, catatan, file_path)
activity_log(id, user_id, aksi, target, waktu)
```

Setiap tabel: **GRANT** untuk `authenticated` + `service_role`, **RLS** aktif:
- `admin` (cek via `has_role`) full access semua tabel.
- `guru` SELECT siswa/kelas/mapel yang diajar; INSERT/UPDATE `nilai` hanya untuk pasangan (mapel, kelas) yang dia ajar.
- `wali_murid` SELECT siswa/nilai/rapor hanya untuk anak yang `wali_user_id = auth.uid()`.

Function `has_role(_user_id, _role)` SECURITY DEFINER untuk dipakai di policy.

## 3. Struktur Rute (TanStack Start)

```text
/auth                       — login & register (default register = wali murid)
/_authenticated/            — gate (managed Supabase)
  /dashboard                — dashboard sesuai role
  /admin/pengguna           — CRUD users + assign role
  /admin/siswa              — CRUD siswa
  /admin/guru               — CRUD guru
  /admin/kelas              — CRUD kelas
  /admin/mapel              — CRUD mata pelajaran
  /admin/tahun-ajaran       — CRUD tahun ajaran + semester
  /admin/rekap-nilai        — tabel rekap + grafik
  /admin/cetak-rapor        — pilih siswa & semester → preview & PDF
  /admin/backup             — list backup, tombol "Backup Sekarang" (download .sql)
  /admin/restore            — upload .sql + konfirmasi
  /admin/pengaturan         — profil, ganti password
  /guru/siswa               — daftar siswa per kelas yang diajar
  /guru/input-nilai         — pilih kelas/mapel/semester → form input nilai
  /wali/rapor               — lihat & unduh rapor anak
  /wali/grafik              — chart perkembangan nilai per semester
```

Layout: sidebar kiri (shadcn `Sidebar`) seperti wireframe, header dengan trigger collapse, notif & profil. Menu sidebar otomatis difilter sesuai role.

## 4. Fitur Utama (mapping ke Use Case SKPL)

- **UC-000 Daftar / UC-001 Login / UC-013 Logout** — `supabase.auth` + halaman `/auth`.
- **UC-002 Kelola Pengguna** — tabel + dialog create/edit/delete, pakai server function `requireSupabaseAuth` + admin check, panggil `supabaseAdmin` di handler untuk Auth Admin API (create user, set password).
- **UC-003 Kelola Data Akademik** — CRUD generic untuk siswa/guru/kelas/mapel/tahun/semester.
- **UC-004 Lihat Rekap Nilai** — chart (Recharts) rata-rata nilai per kelas + tabel detail.
- **UC-005 / UC-009 Cetak & Unduh Rapor** — render komponen Rapor lalu `jsPDF + html2canvas` → download PDF di browser.
- **UC-006 Backup** — server function admin-only: query semua tabel akademik → generate string `INSERT INTO ... VALUES ...;` → return sebagai download `.sql`. Catat di `backup_log`.
- **UC-007 Restore** — upload file `.sql`, server function parse statements `INSERT` (whitelist tabel), jalankan dalam transaksi via `supabaseAdmin.rpc('exec_sql', ...)` (RPC `SECURITY DEFINER` khusus restore yang hanya menerima statement aman). Konfirmasi 2 langkah.
- **UC-008 Lihat Rapor** — wali murid: pilih semester → preview rapor.
- **UC-010 Grafik Perkembangan** — Recharts line chart nilai per mapel lintas semester.
- **UC-011 Lihat Data Siswa** (guru) — filter by kelas yang diajar.
- **UC-012 Input Nilai** (guru) — form tabel: kolom tugas/UTS/UAS, otomatis hitung nilai akhir (`0.3*tugas + 0.3*UTS + 0.4*UAS`), simpan batch.

## 5. Desain Visual

- Tema **biru profesional**: primary `#1E40AF` (blue-800), accent `#3B82F6`, background `#F8FAFC`, surface `#FFFFFF`, text `#0F172A`.
- Font: Inter (UI) + Poppins (heading).
- Layout dashboard sesuai wireframe: stat cards (Total Siswa/Guru/Kelas/Mapel), panel Aksi Cepat, chart rekap, panel Informasi Sistem, Aktivitas Terbaru, Ringkasan Backup, bar chart rata-rata per kelas.
- Komponen pakai shadcn/ui (Card, Table, Dialog, Form, Tabs, Chart).
- Identitas: header "SISTEM BACK-UP RAPOR — Yayasan Pesantren Al-Fatah" + footer alamat.
- Semua warna lewat design token di `src/styles.css` (HSL), tidak hardcode.

## 6. Teknis Penting

- **TanStack Start** + Lovable Cloud (Supabase). Server functions untuk semua mutasi sensitif (`requireSupabaseAuth` + role check).
- Form pakai `react-hook-form` + `zod`.
- Tabel pakai shadcn `Table` + pagination sederhana.
- Chart pakai `recharts` (sudah ada di shadcn `chart`).
- PDF: `bun add jspdf html2canvas`.
- Notifikasi: `sonner` (toast).
- Activity log dicatat tiap aksi penting (login, backup, restore, edit data).

## 7. Urutan Build

1. Enable Lovable Cloud, buat skema + RLS + `has_role` + seed admin awal.
2. Auth pages (`/auth`) + halaman registrasi wali murid.
3. Layout + sidebar role-aware + dashboard Admin (sesuai wireframe).
4. CRUD master Admin (pengguna, siswa, guru, kelas, mapel, tahun ajaran, semester).
5. Modul Guru (lihat siswa, input nilai).
6. Modul Wali Murid (lihat rapor, grafik).
7. Cetak rapor PDF.
8. Backup & Restore SQL.
9. Rekap nilai + activity log + polishing.

## 8. Catatan & Asumsi

- Seed satu akun admin awal lewat migration (email/password akan dikasih tahu setelah build, bisa diganti).
- Restore SQL hanya menerima `INSERT` ke tabel akademik yang di-whitelist; tabel `auth.*` tidak ikut backup/restore (akun user tetap di Auth).
- Wali murid mendaftar mandiri lewat `/auth`, admin lalu menghubungkan akunnya ke data siswa (`siswa.wali_user_id`).
- Format rapor PDF: header sekolah + identitas siswa + tabel nilai per mapel + tanda tangan wali kelas (template default; bisa disesuaikan nanti).

Setujui plan ini dan saya mulai build dari langkah 1.
