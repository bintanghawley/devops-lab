# Project Context — DevOps Lab

## Objective

Proyek personal untuk membangun dan mengelola infrastruktur server Linux secara end-to-end menggunakan lingkungan lokal (Windows 11 + VirtualBox + Ubuntu Server 24.04 LTS) dengan praktik standar industri DevOps.

## Environment Summary

- **Host:** Windows 11 (`i5-12500H`, ~16 GB RAM)
- **VM:** Oracle VirtualBox (`ubuntu-devops-lab`, 2 vCPU, 2048 MB RAM, 25 GB dynamic disk, NAT)
- **Port Forwarding:**
  - `127.0.0.1:2222` -> VM `:22` (SSH)
  - `127.0.0.1:8080` -> VM `:80` (Nginx HTTP)

## Implemented Components

1. **Server Hardening:** Non-root sudo user (`raffi`), UFW (`deny incoming`, allow `22/80/443`), Fail2ban (`sshd` jail), SSH Key (`Ed25519`) dengan `PermitRootLogin no` dan `PasswordAuthentication no`.
2. **Workload Application:** FastAPI task manager + dashboard, `/health`, `/ready`, `/api/status`, `/api/tasks` CRUD, dan 7 unit tests (`pytest`).
3. **Containerization:** Non-root `Dockerfile` + `docker-compose.yml` menjalankan `devops_lab_db` (`postgres:16-alpine` + volume `postgres_data`, port internal only), `devops_lab_app`, dan `devops_lab_nginx` (`nginx:1.27-alpine`).
4. **CI Pipeline:** GitHub Actions (`.github/workflows/ci.yml`) menjalankan `pytest -v` dan `docker build` pada setiap `push`/`pull_request` ke `main`.
5. **Backup & Recovery:** `scripts/backup.sh` (`pg_dump` + `gzip` + rotasi 7 hari + `cron`) dan `scripts/restore.sh` (sudah diuji memulihkan data setelah penghapusan record).
