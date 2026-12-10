# Deployment, Monitoring, & Backup Guide

## 1. CI/CD Workflow

1. Perubahan kode di-commit dan di-push ke branch `main` dari Windows.
2. **GitHub Actions** (`.github/workflows/ci.yml`) otomatis menjalankan:
   - `pytest -v` (7 unit tests)
   - `docker build -t devops-lab-app:ci .`
3. Karena VM berada di NAT lokal, deployment ke server dilakukan secara aman melalui Termius setelah CI hijau:
   ```bash
   cd ~/devops-lab
   git pull
   docker compose up -d --build
   docker compose ps
   ```

## 2. Monitoring Commands

- Status & health container: `docker compose ps`
- Resource container real-time: `docker stats --no-stream`
- Log layanan: `docker compose logs --tail=20`
- Ruang disk Docker: `docker system df`
- Resource server: `uptime`, `free -h`, `df -h /`
- Status endpoint: `curl -s http://127.0.0.1/api/status`

## 3. Database Backup & Restore

- **Manual Backup:**
  ```bash
  ./scripts/backup.sh
  ```
  Menghasilkan file terkompresi di `backups/<db>_YYYYMMDD_HHMMSS.sql.gz` dan menghapus backup yang lebih lama dari 7 hari.
- **Automated Cron Schedule (harian pukul 02:00):**
  ```cron
  0 2 * * * /home/raffi/devops-lab/scripts/backup.sh >> /home/raffi/devops-lab/backups/backup.log 2>&1
  ```
- **Restore Database:**
  ```bash
  ./scripts/restore.sh backups/<filename>.sql.gz
  ```
