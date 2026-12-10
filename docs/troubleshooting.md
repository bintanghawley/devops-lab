# Troubleshooting Guide

Berikut beberapa masalah nyata yang dapat terjadi di lingkungan VirtualBox + Ubuntu + Docker beserta solusinya:

## 1. `watchdog: BUG: soft lockup - CPU#0 stuck` saat instalasi di VirtualBox
- **Penyebab:** Hypervisor Windows (Hyper-V/WSL2/Core Isolation) aktif bersamaan dengan VirtualBox pada CPU multi-core hybrid, menyebabkan jeda penjadwalan CPU sementara ke VM.
- **Solusi:** Tunggu 2–5 menit karena proses instalasi umumnya tetap berjalan di latar belakang, lalu tekan `Enter` jika tampilan tertimpa log kernel.

## 2. `ssh.service` gagal restart setelah edit `/etc/ssh/sshd_config.d/00-hardening.conf`
- **Penyebab:** Kesalahan sintaks (misalnya teks terpotong saat copy-paste blok multi-baris).
- **Solusi:** Gunakan sesi Termius yang masih terbuka atau VirtualBox Console, tulis ulang file konfigurasi, jalankan `sudo sshd -t` untuk memeriksa sintaks, baru jalankan `sudo systemctl restart ssh`.

## 3. `Permission denied` atau izin `dr-x------` setelah `scp` dari Windows
- **Penyebab:** Menyalin folder dari Windows lewat `scp` dapat membuat permission folder menjadi `500` (`dr-x------`).
- **Solusi:** Rapikan izin direktori dan file:
  ```bash
  find ~/devops-lab -type d -exec chmod 755 {} +
  find ~/devops-lab -type f -exec chmod 644 {} +
  ```

## 4. `.env: line 2: Lab: command not found` saat menjalankan skrip Bash
- **Penyebab:** Menggunakan `source .env` ketika ada nilai variabel yang mengandung spasi tanpa tanda kutip (seperti `APP_NAME=DevOps Lab Application`).
- **Solusi:** Ambil hanya variabel yang dibutuhkan dengan `grep` / `cut` daripada mengeksekusi `.env` menggunakan `source`.

## 5. `git pull` gagal karena perubahan `chmod` pada `scripts/*.sh`
- **Penyebab:** Git secara default melacak perubahan izin eksekusi (`fileMode`).
- **Solusi:** Jalankan `git restore scripts/` dan `git config core.fileMode false` di server sebelum `git pull`.
