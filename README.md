# DevOps Lab — End-to-End Infrastructure & Deployment Project

Proyek laboratorium DevOps end-to-end yang dibangun di atas **Ubuntu Server 24.04 LTS** (VirtualBox VM) untuk mempraktikkan administrasi Linux, pengamanan server, containerization dengan Docker & Docker Compose, Nginx reverse proxy, CI pipeline dengan GitHub Actions, monitoring, serta database backup & recovery.

## Architecture

```mermaid
flowchart LR
    Win["Windows 11 Host<br/>(Browser & Termius)"]
    VBox["VirtualBox NAT<br/>2222 -> 22 (SSH)<br/>8080 -> 80 (HTTP)"]
    UFW["UFW Firewall + Fail2ban<br/>(Allow 22, 80, 443)"]
    Nginx["Nginx Container<br/>(Reverse Proxy :80)"]
    App["FastAPI Container<br/>(Uvicorn :8000, non-root)"]
    DB["PostgreSQL 16 Container<br/>(:5432 internal only)"]
    Vol["Docker Volume<br/>(postgres_data)"]

    Win --> VBox --> UFW
    UFW --> Nginx
    Nginx --> App
    App --> DB
    DB --- Vol
```

## Technology Stack

- **Virtualization & OS:** Oracle VirtualBox 7.2, Ubuntu Server 24.04 LTS
- **Remote Access & Security:** OpenSSH (Ed25519 Key Auth, `PermitRootLogin no`, `PasswordAuthentication no`), Termius, UFW, Fail2ban
- **Containers & Reverse Proxy:** Docker Engine, Docker Compose, Nginx (`1.27-alpine`)
- **Application Workload:** Python 3.12, FastAPI, SQLAlchemy, PostgreSQL (`16-alpine`), HTML/CSS/Vanilla JS
- **Testing & CI:** Pytest, HTTPX, GitHub Actions

## Repository Structure

```text
devops-lab/
├── .github/workflows/ci.yml   # GitHub Actions CI (pytest + docker build)
├── app/                       # FastAPI workload (dashboard, CRUD API, /health, /ready)
├── docs/                      # Architecture, setup, deployment, troubleshooting docs
├── nginx/default.conf         # Nginx reverse proxy configuration
├── scripts/
│   ├── backup.sh              # Automated pg_dump + gzip + 7-day retention
│   └── restore.sh             # PostgreSQL restore script
├── tests/test_app.py          # Automated Pytest suite (7 test cases)
├── .env.example               # Environment variable template (no secrets)
├── .gitattributes             # Enforce LF line endings for shell scripts
├── .gitignore                 # Ignore .env, SSH keys, backups, caches
├── Dockerfile                 # Non-root Python 3.12 container with HEALTHCHECK
├── docker-compose.yml         # Multi-container stack (db, app, nginx)
├── requirements.txt           # Pinned Python dependencies
├── PROJECT_CONTEXT.md         # Project scope and verified state
└── README.md
```

## Quick Start (Ubuntu Server)

1. Salin template environment dan sesuaikan password database:
   ```bash
   cp .env.example .env
   chmod 600 .env
   ```
2. Build dan jalankan seluruh container:
   ```bash
   docker compose up -d --build
   docker compose ps
   ```
3. Jalankan automated tests di dalam container:
   ```bash
   docker compose exec app pytest -v
   ```
4. Akses aplikasi dari browser Windows melalui VirtualBox NAT Port Forwarding:
   - Dashboard Web: `http://localhost:8080`
   - Health Check: `http://localhost:8080/health`
   - Readiness Check: `http://localhost:8080/ready`
   - API Docs (Swagger): `http://localhost:8080/docs`

## Backup & Restore

- Backup manual: `./scripts/backup.sh`
- Restore dari file backup: `./scripts/restore.sh backups/<filename>.sql.gz`
- Jadwal otomatis harian (`cron` pukul 02:00): lihat [docs/deployment.md](docs/deployment.md).

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Server Setup Guide](docs/server-setup.md)
- [Deployment & Backup Guide](docs/deployment.md)
- [Troubleshooting Guide](docs/troubleshooting.md)
