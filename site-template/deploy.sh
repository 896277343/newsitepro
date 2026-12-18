#!/usr/bin/env bash
set -Eeuo pipefail

# Parameterized VPS release script (zero hardcoded site names)
# Required in ENV_FILE: APP_NAME, NEXT_PUBLIC_SITE_URL, CMS_API_KEY, CMS_DATA_DIR
ENV_FILE="${1:-/etc/site-template/site.env}"
[[ -f "$ENV_FILE" ]] || { echo "Missing env file: $ENV_FILE" >&2; exit 1; }

set -a
source "$ENV_FILE"
set +a

: "${APP_NAME:?Set APP_NAME in $ENV_FILE}"
: "${CMS_DATA_DIR:?Set CMS_DATA_DIR in $ENV_FILE}"

APP_DIR="/srv/${APP_NAME}/repository"
RELEASE_ROOT="/srv/${APP_NAME}/releases"
CURRENT_LINK="/srv/${APP_NAME}/current"

cd "$APP_DIR"
SHA="$(git rev-parse --short=7 HEAD)"

npm ci --include=dev --no-audit --no-fund
SITE_BUILD_DIR=".next" npm run build

RELEASE="${RELEASE_ROOT}/${SHA}-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$RELEASE/.next" "$CMS_DATA_DIR"
cp -a .next/standalone/. "$RELEASE/"
cp -a .next/static "$RELEASE/.next/static"
cp -a public "$RELEASE/public"
mkdir -p "$RELEASE/.next/cache"

ln -sfnT "$RELEASE" "$CURRENT_LINK"
systemctl restart "$APP_NAME"
echo "Deployed ${APP_NAME} -> ${RELEASE} (data dir preserved at ${CMS_DATA_DIR})"
