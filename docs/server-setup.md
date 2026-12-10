# Server Setup Guide (Ubuntu Server 24.04 LTS)

## 1. VirtualBox VM Configuration

- **Name:** `ubuntu-devops-lab`
- **OS:** Ubuntu Server 24.04.5 LTS (64-bit AMD64, manual installation)
- **Resources:** 2 vCPU, 2048 MB RAM, 25 GB dynamically allocated disk
- **Network:** Adapter 1 attached to **NAT** with Port Forwarding:
  - `ssh`: TCP `127.0.0.1:2222` -> `:22`
  - `web`: TCP `127.0.0.1:8080` -> `:80`

## 2. SSH Key Authentication & Hardening

1. Public key `Ed25519` disimpan pada `/home/raffi/.ssh/authorized_keys` (`chmod 700 ~/.ssh`, `chmod 600 ~/.ssh/authorized_keys`).
2. Drop-in config `/etc/ssh/sshd_config.d/00-hardening.conf` (dibaca sebelum `50-cloud-init.conf`):
   ```text
   PermitRootLogin no
   PasswordAuthentication no
   PubkeyAuthentication yes
   ```
3. Validasi sintaks dengan `sudo sshd -t` sebelum `sudo systemctl restart ssh`.

## 3. Firewall (UFW) & Fail2ban

- **UFW Policy:** `default deny incoming`, `default allow outgoing`, allow `22/tcp`, `80/tcp`, `443/tcp`.
- **Fail2ban:** `fail2ban` aktif dengan jail `sshd` (`sudo fail2ban-client status sshd`).

## 4. Docker Engine & Docker Compose

Dipasang melalui repository resmi Docker (`apt` source `noble stable`) dengan paket:
`docker-ce`, `docker-ce-cli`, `containerd.io`, `docker-buildx-plugin`, `docker-compose-plugin`, dan menambahkan user `raffi` ke group `docker`.
