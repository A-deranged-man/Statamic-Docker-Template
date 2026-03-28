#! /bin/bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# change to site directory
cd "$SCRIPT_DIR/site" || exit
# change owner and group to www-data user
chown -R www-data:www-data .
# make directories group-writable, set sticky bit
find . -path ./node_modules -prune -o -type d -exec chmod 2775 {} \;
# make files group-writable
find . -path ./node_modules -prune -o -type f -exec chmod 0664 {} \;