#!/bin/bash
set -e

echo "=== After Install (Staging) ==="

# Set ownership
chown -R ec2-user:ec2-user /var/www/car-search-2

# Configure CloudWatch log group
LOG_GROUP="/aws/codedeploy/car-search-2-staging"
echo "CloudWatch log group: $LOG_GROUP"

# Download environment file from S3
echo "Downloading environment file..."
aws s3 cp s3://car-search-2-staging-secrets/env.staging /var/www/car-search-2/.env.local

# Install dependencies
cd /var/www/car-search-2
echo "Installing dependencies..."
npm ci

# Build the application
echo "Building application..."
NODE_OPTIONS=--max-old-space-size=2048 npm run build

echo "=== After Install Complete ==="
