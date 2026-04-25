# dylan-baker.software

## What this repo does

Provides a fully dockerised Statamic CMS environment with Nginx, PHP-FPM, and Node.js containers, designed to run behind an Nginx reverse proxy in both development and production. I use it for https://dylan-baker.software

## Prerequisites
- WSL/Ubuntu-based system
- sudo privileges for the executing user (first user account created in WSL has these by default)
- The `reverse-proxy` stack running on the same host (provides HTTPS termination and the `proxynet` Docker network)

## Getting started

1. Clone this repository into a local working directory
2. Open your local working directory in a terminal and run `./setup.sh` to begin the setup process
3. Enter your password when prompted
4. Choose whether this is a **development** or **production** setup when prompted
   - **Development**: Installs Xdebug, sets file ownership to your user (group `www-data`)
   - **Production**: No Xdebug, sets file ownership to `www-data:www-data`
5. Wait while host dependencies are installed, a custom image is built and containers started
6. The Statamic installer will ask if you want to install a blank site or a Starter Kit. Choose a blank site.
7. Choose yes when prompted to set up your first super admin user. Enter your email address, name and password (8 characters minimum, 16 recommended)
8. A setup complete message displays once setup is complete

## Overview

The setup.sh script automates the configuration of a complete Statamic CMS environment with Docker containers, proper permissions, and all necessary dependencies.

## What the Script Does

### 1. Dependency Installation
- **Docker**: Installs the latest Docker Engine, CLI, containerd, and Docker Compose

### 2. Development or Production Configuration
- Prompts the user to choose development or production setup
- **Development**: Enables Xdebug in the PHP container and uses development-friendly file permissions
- **Production**: Disables Xdebug and uses locked-down `www-data` ownership

### 3. Docker Network Setup
- Creates a Docker network named `proxynet` if it doesn't already exist
- This network is shared with the reverse proxy for container communication

### 4. User and Group Configuration
- Ensures the `www-data` group exists with GID 33
- Adds the current user to the `www-data` group for proper file permissions

### 5. Container Management
- Builds and starts all Docker containers defined in `compose.yml` in detached mode
- Creates a new Statamic site inside the PHP container at `/var/www/html`

### 6. Frontend Tooling Setup
- Copies `package.json` and Vite config files from `config/` into `site/`
- Installs npm packages inside the Node container

### 7. Permissions
- Runs the appropriate permissions script based on the dev/prod choice

## Important Notes
- After running the script, you need to **restart your terminal session** or log out and back in for group membership changes to take effect
- **Development**: Access the site at `https://test.dylan-baker.software` (requires the reverse proxy and a hosts file entry)
- **Production**: Access the site at `https://dylan-baker.software`
- Direct access is also available at `http://localhost:8080` (bypasses the reverse proxy)
- The script can be safely re-run and will skip already installed components. The Statamic installer will not overwrite an existing install, so to re-run this you must first remove the contents of the `./site/` directory (including dotfiles) and run `./setup.sh` again.

## Project Structure

```
dylan-baker.software/
├── config/
│   ├── conf.d/default.conf       # Nginx site config (mounted into site container)
│   ├── php/custom.ini            # PHP config overrides (mounted into PHP container)
│   ├── vite/vite.config.js       # Vite config (copied into site/ during setup)
│   ├── vite/site.js              # JS entry point (copied into site/ during setup)
│   └── package.json              # Node dependencies (copied into site/ during setup)
├── site/                         # Statamic site (created during setup, gitignored)
├── compose.yml
├── Dockerfile
├── setup.sh
├── permissions.sh
└── development-permissions.sh
```

## Docker Compose

### Overview

`compose.yml` sets up a multi-container Statamic CMS environment using Docker Compose, consisting of an Nginx web server, a custom PHP application container, and a Node.js container for frontend tooling.

### Nginx (`site` service)
- **Image**: Official nginx image
- **Container Name**: `dbs-site`
- **Port Mapping**: Exposes the application on `http://localhost:8080` (host) → `80` (container)
- **Dependencies**: Waits for PHP service to be ready
- **Networks**: Connects to both default and `proxynet` networks
- **Volumes**:
  - `./site:/var/www/html` - Mounts the Statamic site
  - `./config/conf.d:/etc/nginx/conf.d/:ro` - Read-only Nginx configuration
- **Restart Policy**: Automatically restarts unless manually stopped

### PHP (`php` service)
- **Image**: Custom build from `Dockerfile`
- **Container Name**: `dbs-php`
- **Build Args**:
  - `INSTALL_XDEBUG` - Set to `true` for development (defaults to `false`)
- **Volumes**:
  - `./config/php/custom.ini:/usr/local/etc/php/conf.d/custom.ini:ro` - PHP configuration
  - `./site:/var/www/html` - Shared site codebase
- **Restart Policy**: Automatically restarts unless manually stopped

### Node.js (`node` service)
- **Image**: Node.js 22 Alpine
- **Container Name**: `dbs-node`
- **Working Directory**: `/app` (maps to `./site`)
- **Networks**: Connects to both default and `proxynet` networks (so the reverse proxy can reach Vite's HMR server)
- **Volumes**:
  - `./site:/app` - Mounts the Statamic site directory
- **Restart Policy**: Automatically restarts unless manually stopped

## Networks

- **proxynet**: External Docker network shared with the reverse proxy
- **default**: Default Docker network for inter-container communication

## Reverse Proxy Integration

The site is designed to run behind the Nginx reverse proxy in the `reverse-proxy/` directory.

### Production (`dylan-baker.software`)
- HTTPS traffic is proxied to `dbs-site` (the Nginx site container)
- Assets are pre-built with `npm run build`

### Development (`test.dylan-baker.software`)
- HTTPS traffic is proxied to `dbs-site` for PHP pages
- Vite dev server requests (`@vite`, `@id`, `@fs`, `__vite_ping`, `resources/`, `node_modules/`) are proxied to `dbs-node:5173` with WebSocket upgrade support for HMR
- The browser connects to `wss://test.dylan-baker.software:443` for Hot Module Replacement, which the reverse proxy forwards to the Vite dev server inside Docker

## Architecture

```
Browser
  │
  ▼
Reverse Proxy (nginx-proxy:443)
  │
  ├── PHP pages ──→ dbs-site:80 ──→ dbs-php:9000
  │                     ↑                  ↑
  │                Site Files        PHP Configuration
  │
  └── Vite HMR ──→ dbs-node:5173 (WebSocket upgrade)
                        ↑
                   Site Files (./site)
```

## Usage

Run `docker compose up -d` to start the complete Statamic CMS stack.

### Vite Commands

```bash
docker compose exec node npm run dev    # Start Vite dev server (development)
docker compose exec node npm run build  # Production build
```

## Dockerfile

Dockerfile creates a custom PHP-FPM 8.4 image optimized for running Statamic CMS, with all necessary extensions and tooling pre-installed.

### Base Image
- **PHP 8.4-FPM**: Uses the official PHP 8.4 FPM (FastCGI Process Manager) image as foundation

### Packages

- `git` - Version control for Composer dependencies
- `libfreetype6-dev`, `libjpeg62-turbo-dev`, `libpng-dev` - Graphics libraries for GD extension
- `zip`, `unzip` - Archive utilities for package management

### PHP Extensions

### GD Image Processing
- Configured with FreeType and JPEG support
- Enables image manipulation and processing capabilities

### BCMath
- Provides arbitrary precision mathematics
- Essential for complex calculations and financial operations

### Exif
- Reads EXIF metadata from image files
- Crucial for handling image uploads and media management

### Development Tools

### Composer
- Copies latest Composer from official Composer Docker image
- Installed globally at `/usr/local/bin/composer`
- Sets `COMPOSER_HOME` to `/root/.composer`
- Adds Composer's global vendor binaries to system `PATH`

### Statamic CLI
- Installs Statamic Command Line Interface globally via Composer

### Xdebug (Optional)
- Conditionally installed via `INSTALL_XDEBUG` build argument
- Configures debug mode with `host.docker.internal` as client host
- Starts debugging with every request when enabled
