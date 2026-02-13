#!/bin/bash
set -e

echo "=== Application Start (Production) ==="

cd /var/www/car-search-2

# Start or reload the application with PM2
pm2 reload ecosystem.config.js --only car-search-2 || pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Show status
pm2 status

echo "=== Application Start Complete ==="
