#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BACKUP_DIR="${PROJECT_DIR}/backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

cd "${PROJECT_DIR}"

if [ ! -f ".env" ]; then
    echo "Error: .env file not found in ${PROJECT_DIR}" >&2
    exit 1
fi

get_env_value() {
    local key="$1"
    local val
    val="$(grep -E "^${key}=" .env | tail -n 1 | cut -d '=' -f2- | tr -d '\r')"
    val="${val%\"}"
    val="${val#\"}"
    printf '%s' "${val}"
}

POSTGRES_USER="$(get_env_value POSTGRES_USER)"
POSTGRES_DB="$(get_env_value POSTGRES_DB)"

mkdir -p "${BACKUP_DIR}"
BACKUP_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.sql.gz"

docker compose exec -T db pg_dump \
    -U "${POSTGRES_USER}" \
    -d "${POSTGRES_DB}" \
    --clean \
    --if-exists | gzip > "${BACKUP_FILE}"

if [ ! -s "${BACKUP_FILE}" ]; then
    echo "Error: Backup file is empty: ${BACKUP_FILE}" >&2
    rm -f "${BACKUP_FILE}"
    exit 1
fi

find "${BACKUP_DIR}" -name "*.sql.gz" -type f -mtime +7 -delete

echo "Backup created: ${BACKUP_FILE} ($(du -h "${BACKUP_FILE}" | cut -f1))"
