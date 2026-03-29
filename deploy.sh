#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR" || exit

echo "Pulling latest changes..."
git pull origin main

echo "Building production assets..."
docker compose exec node npm run build

echo "Fixing permissions..."
sudo bash "$SCRIPT_DIR/permissions.sh"

echo "Deploy complete!"

