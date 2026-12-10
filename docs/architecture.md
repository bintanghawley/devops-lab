# Architecture Overview

## System Topology

```mermaid
flowchart TB
    subgraph Host["Windows 11 Host"]
        Browser["Web Browser<br/>http://localhost:8080"]
        Termius["Termius SSH Client<br/>127.0.0.1:2222"]
        VBoxNAT["VirtualBox NAT Engine"]
    end

    subgraph VM["Ubuntu Server 24.04 LTS (devops-lab)"]
        UFW["UFW Firewall (22, 80, 443) + Fail2ban"]
        SSH["OpenSSH Server (:22, Key-only)"]

        subgraph Docker["Docker Network: devops_net (bridge)"]
            Nginx["devops_lab_nginx<br/>nginx:1.27-alpine (:80)"]
            App["devops_lab_app<br/>FastAPI + Uvicorn (:8000)"]
            DB["devops_lab_db<br/>postgres:16-alpine (:5432)"]
        end

        Volume[("Docker Volume:<br/>postgres_data")]
        Backups["Local Backups:<br/>~/devops-lab/backups/*.sql.gz"]
    end

    subgraph GitHub["GitHub"]
        Repo["Repository (main)"]
        Actions["GitHub Actions CI<br/>pytest + docker build"]
    end

    Browser --> VBoxNAT --> UFW --> Nginx --> App --> DB
    Termius --> VBoxNAT --> UFW --> SSH
    DB --- Volume
    DB -. "pg_dump (cron)" .-> Backups
    Repo --> Actions
```

## Security & Network Boundaries

1. **NAT Isolation:** VM tidak terekspos langsung ke jaringan Wi-Fi/internet. Hanya port `2222` (SSH) dan `8080` (HTTP) pada `127.0.0.1` di Windows yang diteruskan ke VM.
2. **Database Isolation:** Container `devops_lab_db` hanya terhubung ke internal bridge network `devops_net` dan tidak memetakan port `5432` ke host Ubuntu.
3. **Least Privilege:**
   - Aplikasi di dalam container berjalan sebagai user non-root `appuser`.
   - Manajemen server menggunakan akun `raffi` dengan `sudo`, bukan login langsung sebagai `root`.
   - Login SSH hanya menerima kunci kriptografi `Ed25519`.
