#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR" || exit

# Check and install packages on host
check_and_install() {
  if ! command -v "$1" &> /dev/null; then
    echo "$1 not found. Installing..."
    case "$1" in
      docker )
        # Remove conflicting packages if any
        for pkg in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do sudo apt-get remove $pkg; done
        # Add Docker's official GPG key:
        sudo apt-get update
        sudo apt-get install ca-certificates curl
        sudo install -m 0755 -d /etc/apt/keyrings
        sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
        sudo chmod a+r /etc/apt/keyrings/docker.asc
        # Add the repository to Apt sources:
        echo \
          "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
          $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | \
          sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
        sudo apt-get update
        # Install the Docker packages
        sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
        ;;
      *)
        echo "Unknown package: $1"
        ;;
    esac
  else
    echo "$1 is already installed."
  fi
}

# Install Docker if not present
check_and_install docker

# Development or production prompt
read -p "Is this a development setup? (y/N): " dev_choice
if [[ "$dev_choice" =~ ^[Yy]$ ]]; then
  IS_DEV=true
  export INSTALL_XDEBUG=true
else
  IS_DEV=false
  export INSTALL_XDEBUG=false
fi

# Detect Windows host IP for xDebug (WSL2 only) (Could be improved by checking for WSL2 specifically, but this is a common heuristic)
if grep -qi microsoft /proc/version 2>/dev/null; then
  WINDOWS_HOST_IP=$(ip route show default | awk '{print $3}')
  echo "DOCKER_HOST_IP=$WINDOWS_HOST_IP" > "$SCRIPT_DIR/.env"
  echo "WSL2 detected. Set DOCKER_HOST_IP=$WINDOWS_HOST_IP in .env for xDebug connectivity."
fi

# Docker network setup
if ! docker network ls | grep -q proxynet; then
  docker network create proxynet
else
  echo "Docker network 'proxynet' already exists."
fi

# 'www-data' group setup on host
if getent group www-data > /dev/null; then
  echo "Group 'www-data' already exists."
else
  if group_info=$(getent group 33); then
    EXISTING_GROUP_NAME=${group_info%%:*}
    echo "GID 33 is already in use by group '$EXISTING_GROUP_NAME'."
  else
    echo "Creating group 'www-data' with GID 33."
    sudo groupadd -g 33 www-data
  fi
fi

# Add current user to www-data group on host
CURRENT_USER="${SUDO_USER:-$(whoami)}"
sudo usermod -aG www-data "$CURRENT_USER"

# Build and start containers
docker compose up -d --build

# Create a new Statamic site at /var/www/html inside the container
docker compose exec -it php statamic new .

# Trust all proxies — the site runs behind a reverse proxy so Laravel must
# treat forwarded headers (X-Forwarded-For/Proto/Host) as trustworthy,
# otherwise it generates http:// URLs and triggers mixed-content errors.
cp "$SCRIPT_DIR/config/php/configure-trusted-proxies.php" "$SCRIPT_DIR/site/"
docker compose exec php php /var/www/html/configure-trusted-proxies.php
rm "$SCRIPT_DIR/site/configure-trusted-proxies.php"

# Copy package.json and vite config files into the site
cp "$SCRIPT_DIR"/config/package.json "$SCRIPT_DIR"/site/
cp "$SCRIPT_DIR"/config/vite/* "$SCRIPT_DIR"/site/

# Install npm packages inside the node container
docker compose exec node npm install

# Fix permissions using the appropriate script
if [ "$IS_DEV" = true ]; then
  sudo bash "$SCRIPT_DIR/development-permissions.sh" "$CURRENT_USER"
else
  sudo bash "$SCRIPT_DIR/permissions.sh"
fi

# Setup complete message
echo ""
echo "Setup complete! Please restart your terminal or log out and back in for group changes to take effect."
echo ""
echo "You'll now need to go to site/.env and change APP_URL to the name of the correct domain"
echo "then go to site/vite.config.js and change the server host to the same domain."
echo ""
echo "If you're developing, ensure you have the correct domain set before running docker compose exec node npm run dev"
echo ""
echo "Usage:"
echo "  Vite dev server:  docker compose exec node npm run dev"
echo "  Vite build:       docker compose exec node npm run build"
