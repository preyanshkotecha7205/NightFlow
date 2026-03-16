#!/bin/bash
set -euo pipefail

# =============================================
# Nightflow EC2 Bootstrap Script
# Installs Docker, Node.js, clones repo, and starts the API
# =============================================

export DEBIAN_FRONTEND=noninteractive

echo ">>> Updating system packages..."
apt-get update -y && apt-get upgrade -y

# Install Docker
echo ">>> Installing Docker..."
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

# Install Docker Compose plugin
apt-get install -y docker-compose-plugin

# Install Node.js 20 (for running Prisma migrations directly)
echo ">>> Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Install Git
apt-get install -y git

# Create app user
useradd -m -s /bin/bash nightflow || true
usermod -aG docker nightflow

# Create app directory
mkdir -p /opt/nightflow
chown nightflow:nightflow /opt/nightflow

# Write environment file
cat > /opt/nightflow/.env << 'ENVEOF'
NODE_ENV=${environment}
PORT=3000
DATABASE_URL=${db_url}
JWT_SECRET=${jwt_secret}
STRIPE_SECRET_KEY=${stripe_secret_key}
STRIPE_WEBHOOK_SECRET=${stripe_webhook_secret}
DASHBOARD_URL=https://dashboard-${environment}.${domain_name}
PUBLIC_URL=https://${environment}.${domain_name}
API_BASE_URL=https://api-${environment}.${domain_name}
ENVEOF

chmod 600 /opt/nightflow/.env
chown nightflow:nightflow /opt/nightflow/.env

# Clone the repository
echo ">>> Cloning Nightflow repository..."
su - nightflow -c "cd /opt/nightflow && git clone https://github.com/arojitdas43/nightflow.git app || true"

# Build and start the backend
echo ">>> Building and starting backend..."
cd /opt/nightflow/app/backend

# Install dependencies and run migrations
npm ci
cp /opt/nightflow/.env .env
npx prisma generate
npx prisma db push

# Run seed (only on first deploy)
npm run seed || echo "Seed may have already been run"

# Build TypeScript
npx tsc

# Create systemd service
cat > /etc/systemd/system/nightflow-api.service << 'SVCEOF'
[Unit]
Description=Nightflow API Server
After=network.target

[Service]
Type=simple
User=nightflow
WorkingDirectory=/opt/nightflow/app/backend
EnvironmentFile=/opt/nightflow/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
SVCEOF

# Enable and start the service
systemctl daemon-reload
systemctl enable nightflow-api
systemctl start nightflow-api

# Install Nginx as reverse proxy
echo ">>> Setting up Nginx reverse proxy..."
apt-get install -y nginx

cat > /etc/nginx/sites-available/nightflow << 'NGINXEOF'
server {
    listen 80;
    server_name api-${environment}.${domain_name};

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINXEOF

ln -sf /etc/nginx/sites-available/nightflow /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx

# Install Certbot for HTTPS
echo ">>> Installing Certbot for SSL..."
apt-get install -y certbot python3-certbot-nginx
# Auto-provision will happen after DNS propagates:
# certbot --nginx -d api-${environment}.${domain_name} --non-interactive --agree-tos -m admin@${domain_name}

echo ">>> Nightflow API bootstrap complete!"
echo ">>> API running at http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):3000"
