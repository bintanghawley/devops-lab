#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
    echo "Usage: $0 <path-to-backup.sql.gz>" >&2
    exit 1
fi

BACKUP_FILE="$1"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [ ! -f "${BACKUP_FILE}" ]; then
    echo "Error: Backup file not found: ${BACKUP_FILE}" >&2
    exit 1
fi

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

if [[ "${BACKUP_FILE}" == *.gz ]]; then
    gunzip -c "${BACKUP_FILE}" | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"
else
    cat "${BACKUP_FILE}" | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"
fi

echo "Database restored successfully from: ${BACKUP_FILE}"
