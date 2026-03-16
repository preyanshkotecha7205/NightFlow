#!/bin/bash
set -euo pipefail

# =============================================
# Nightflow — Deploy to EC2 Staging
# Usage: ./deploy.sh <EC2_IP> [SSH_KEY_PATH]
# =============================================

EC2_IP="${1:?Usage: ./deploy.sh <EC2_IP> [SSH_KEY_PATH]}"
SSH_KEY="${2:-~/.ssh/nightflow-staging-key.pem}"
REMOTE_USER="nightflow"
REMOTE_DIR="/opt/nightflow/app"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🚀 Deploying Nightflow to ${EC2_IP}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Pull latest code on the server
echo ">>> Pulling latest code..."
ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$REMOTE_USER@$EC2_IP" \
  "cd $REMOTE_DIR && git pull origin main"

# 2. Install dependencies and run migrations
echo ">>> Installing deps & running migrations..."
ssh -i "$SSH_KEY" "$REMOTE_USER@$EC2_IP" \
  "cd $REMOTE_DIR/backend && npm ci && npx prisma generate && npx prisma db push"

# 3. Rebuild TypeScript
echo ">>> Building TypeScript..."
ssh -i "$SSH_KEY" "$REMOTE_USER@$EC2_IP" \
  "cd $REMOTE_DIR/backend && npx tsc"

# 4. Restart the service
echo ">>> Restarting API service..."
ssh -i "$SSH_KEY" "$REMOTE_USER@$EC2_IP" \
  "sudo systemctl restart nightflow-api"

# 5. Health check
echo ">>> Waiting 3 seconds for startup..."
sleep 3
HEALTH=$(ssh -i "$SSH_KEY" "$REMOTE_USER@$EC2_IP" "curl -s http://localhost:3000/health")
echo ">>> Health check: $HEALTH"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Deployment complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
