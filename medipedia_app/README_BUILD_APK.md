# Panduan Build APK Gratis di GitHub (Tanpa API Key & Tanpa Android Studio)

## 1. Mode 100% Gratis Tanpa API Key
- Aplikasi Flutter **`medipedia_app/`** sudah dikonfigurasi berjalan **langsung di HP Android tanpa API key dan tanpa server berbayar**:
  - **Offline-First SQLite:** 28 bab WHO ICD-11, 16 penyakit umum, 22 obat Indonesia + 81 mapping KFA/BPOM, dan cek interaksi lokal tertanam di APK.
  - **Online Publik Gratis (Tanpa API Key):** Pencarian obat & interaksi menggunakan `https://api.fda.gov/drug/label.json` dan pencarian kode penyakit tambahan memakai `https://clinicaltables.nlm.nih.gov/api/icd10cm/v3/search` secara langsung.
- Backend proxy **`backend-proxy/`** bersifat **opsional** apabila nanti Anda ingin menambahkan kredensial WHO ICD-API OAuth 2.0 atau *rate limit* openFDA yang lebih tinggi.

## 2. Build File `.apk` Otomatis & Gratis di GitHub Actions
File workflow CI/CD sudah tersedia di `.github/workflows/build-apk.yml`. Anda tidak perlu menginstal Flutter atau Android Studio di komputer.

1. Klik tombol **GitHub** pada chat AI Studio untuk push/sync proyek ini ke repositori GitHub Anda (bisa repo publik maupun privat gratis).
2. Setelah push selesai, buka repositori GitHub Anda -> tab **Actions**.
3. Workflow **"Build Medipedia ID APK (Gratis / No API Key)"** akan otomatis berjalan (atau klik **Run workflow** secara manual).
4. Setelah status berubah menjadi hijau (sekitar 3–5 menit), klik hasil *workflow run* tersebut lalu unduh **Artifacts > `medipedia-id-apk`**.
5. Ekstrak file ZIP tersebut, maka Anda mendapatkan:
   - `app-release.apk` (APK universal untuk semua HP Android)
   - `app-arm64-v8a-release.apk` (APK ukuran lebih ringkas untuk HP Android modern 64-bit)

## 3. Build Lokal Opsional (Jika Menggunakan PC Sendiri)
```bash
cd medipedia_app
flutter create --platforms=android --org id.medipedia.app --project-name medipedia_app .
flutter pub get
flutter build apk --release
```
Jika nanti Anda menjalankan backend proxy sendiri, Anda tetap dapat mengaturnya dari halaman **Pengaturan > URL Backend Proxy (Opsional)** di dalam aplikasi tanpa perlu *compile* ulang APK.
