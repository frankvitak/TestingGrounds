# DevOps Guide — Car Search 2.0

Complete deployment and infrastructure documentation for the Car Search 2.0 application.

## Architecture Overview

```
GitHub (push to main) → GitHub Actions → CodeDeploy (S3 artifact)
                                              ↓
EC2 (ASG) ← CodeDeploy Agent pulls artifact
    ↓
after-install.sh: pull env from S3, npm ci, npm run build
application-start.sh: PM2 reload/start
    ↓
nginx (port 80) → reverse proxy → Next.js (PM2, port 3000)
    ↓
ALB (HTTPS :443, wildcard cert) → internet
```

## AWS Resources

All resources are managed by CloudFormation (`template.yml`) with the stack name `car-search-2-staging`.

| Resource | Name Pattern | Purpose |
|----------|-------------|---------|
| CloudFormation Stack | `car-search-2-staging` | IaC for all resources below |
| EC2 Instance | `CarEdge Search 2.0 - Staging` | Application server (t2.small) |
| Auto Scaling Group | `car-search-2-Staging-asg` | Instance management (min 1, max 2) |
| Launch Template | `car-search-2-Staging-lt` | EC2 config (AMI, instance type, UserData) |
| ALB | `car-search-2-Staging-alb` | HTTPS termination, routing |
| Target Group | `car-search-2-Staging-tg` | Health checks, instance registration |
| CodeDeploy App | `car-search-2-Staging` | Deployment orchestration |
| Deployment Group | `car-search-2-Staging-deployment-group` | Links CodeDeploy to ASG |
| S3 Bucket | `car-search-2-staging-secrets` | Environment file (`env.staging`) |
| S3 Bucket | `car-search-2-static-assets-staging` | Static assets (future CDN use) |
| S3 Bucket | `caredge-codedeploy-artifacts` | CodeDeploy zip artifacts (shared) |
| IAM Role | `car-search-2-Staging-ec2-role` | EC2 permissions (S3, CloudWatch, CodeDeploy, SSM) |
| IAM Role | `car-search-2-Staging-codedeploy-role` | CodeDeploy service role |
| Security Group | `car-search-2-Staging-alb-sg` | ALB: inbound 80/443 from internet |
| Security Group | `car-search-2-Staging-ec2-sg` | EC2: inbound 80 from ALB only |

### Key AWS Values (Staging)

| Parameter | Value |
|-----------|-------|
| AMI | `ami-0946edec7df107827` (pre-baked with Node 20, PM2, nginx, CodeDeploy agent) |
| VPC | `vpc-01659ee2c0e4f2bc4` (caredgeapp-vpc) |
| Public Subnets (ALB) | `subnet-03c2ec472563f3da3` (us-east-1a), `subnet-027a409489135fa70` (us-east-1b) — route to IGW |
| Private Subnets (EC2) | `subnet-0072b8f78fb02ea8e`, `subnet-09538f5ad6af29402` — route to NAT gateway |
| ACM Certificate | `arn:aws:acm:us-east-1:827082492342:certificate/0789f425-d67f-4e26-84a4-32bd66f94004` (*.caredge.com) |
| Key Pair | `ce_staging_rsa_pem` |
| Instance Type | `t2.small` |
| Region | `us-east-1` |

### Network Architecture

- **ALB** lives in **public subnets** (internet-facing, routed to IGW)
- **EC2 instances** live in **private subnets** (routed to NAT gateway for outbound access)
- Instances have **no public IP** — outbound traffic (S3, SSM, CodeDeploy, npm) goes through NAT
- Access instances via **SSM Session Manager** only (no SSH port open)

## Deployment Pipeline

### Staging (automatic)

1. Developer pushes to `main` (typically via merged PR from `develop`)
2. `.github/workflows/deploy-staging.yml` triggers
3. GitHub Actions runs `npm run deploy-staging` which:
   - Pushes a CodeDeploy artifact zip to `s3://caredge-codedeploy-artifacts/car-search-2-staging.zip`
   - Creates a CodeDeploy deployment
4. CodeDeploy agent on EC2 pulls the artifact
5. `aws/scripts/after-install.sh` runs:
   - Downloads `env.staging` from S3 as `.env.local`
   - Runs `npm ci`
   - Runs `npm run build`
6. `aws/scripts/application-start.sh` runs:
   - `pm2 reload ecosystem.config.js --only car-search-2`
7. App is live on port 3000, served via nginx on port 80, behind ALB on 443

### Production (manual release)

1. Run `./scripts/release.sh [version]` from `main` branch
2. This creates a git tag and GitHub Release
3. `.github/workflows/deploy-production.yml` triggers on release
4. Same flow as staging but uses `appspec-production.yml` and production S3 buckets

## Environment Variables

The env file lives on S3 and is pulled to the EC2 instance during each deployment.

| Location | Bucket | Key |
|----------|--------|-----|
| Staging | `car-search-2-staging-secrets` | `env.staging` |
| Production | `car-search-2-production-secrets` | `env.production` |

### Required Variables

```
TYPESENSE_HOST=<hostname, no protocol>
TYPESENSE_API_KEY=<typesense api key>
TYPESENSE_HEADER_AUTH=<value for X-TS-AUTH header>
```

### Optional Variables (have defaults)

```
TYPESENSE_PORT=443
TYPESENSE_PROTOCOL=https
TYPESENSE_NEW_COLLECTION=listings_new
TYPESENSE_USED_COLLECTION=listings_used
```

### Updating Environment Variables

```bash
# Edit the file locally, then upload:
aws s3 cp env.staging s3://car-search-2-staging-secrets/env.staging

# The new values take effect on the next deployment.
# To apply immediately, trigger a redeployment.
```

## CloudFormation Stack Management

### Create (first time)

```bash
aws cloudformation create-stack \
  --stack-name car-search-2-staging \
  --template-body file://template.yml \
  --capabilities CAPABILITY_NAMED_IAM
```

All parameters have defaults baked in. No `--parameters` flag needed for staging.

### Update (after template changes)

```bash
aws cloudformation update-stack \
  --stack-name car-search-2-staging \
  --template-body file://template.yml \
  --capabilities CAPABILITY_NAMED_IAM
```

### Delete (tear down everything)

```bash
aws cloudformation delete-stack --stack-name car-search-2-staging
```

**Note**: S3 buckets have `DeletionPolicy: Retain` — they survive stack deletion. This protects env files and static assets. To fully remove them, delete the buckets manually via S3 console or CLI after the stack is deleted.

### Monitor stack events

```bash
aws cloudformation describe-stack-events --stack-name car-search-2-staging
aws cloudformation wait stack-create-complete --stack-name car-search-2-staging
```

## Instance Access

Instances are in private subnets with no public IP. Outbound internet goes through NAT gateway. Access via SSM:

```bash
aws ssm start-session --target <instance-id>
```

No SSH port is open. The AMI has the SSM agent pre-installed and the IAM role includes `AmazonSSMManagedInstanceCore`. SSM connectivity requires the NAT gateway to be running.

### Common commands once connected

```bash
# Check app status
pm2 status
pm2 logs car-search-2

# Check nginx
systemctl status nginx
cat /etc/nginx/conf.d/car-search-2.conf

# Check CodeDeploy agent
systemctl status codedeploy-agent

# View deployment logs
cat /var/www/car-search-2/logs/combined.log

# Manual restart
cd /var/www/car-search-2
pm2 reload ecosystem.config.js --only car-search-2
```

## DNS Setup

After the stack is created, the ALB DNS name is available in the stack outputs:

```bash
aws cloudformation describe-stacks --stack-name car-search-2-staging \
  --query "Stacks[0].Outputs[?OutputKey=='ALBDNSName'].OutputValue" --output text
```

Create a CNAME record pointing your staging subdomain to this ALB DNS name.

## File Reference

| File | Purpose | Safe to edit? |
|------|---------|---------------|
| `template.yml` | CloudFormation IaC — creates all AWS resources | NO — affects live infra |
| `appspec.yml` | CodeDeploy manifest for staging | Careful — affects deploy pipeline |
| `appspec-production.yml` | CodeDeploy manifest for production | Careful — affects deploy pipeline |
| `aws/scripts/after-install.sh` | Staging: env pull, npm ci, build | Careful — affects deploy pipeline |
| `aws/scripts/after-install-production.sh` | Production: same + static asset upload | Careful — affects deploy pipeline |
| `aws/scripts/application-start.sh` | Staging: PM2 start/reload | Careful — affects deploy pipeline |
| `aws/scripts/application-start-production.sh` | Production: PM2 start/reload | Careful — affects deploy pipeline |
| `ecosystem.config.js` | PM2 process config (port, logs, memory) | Careful — affects app runtime |
| `.awsignore` | Files excluded from CodeDeploy zip | Safe |
| `.github/workflows/deploy-staging.yml` | GitHub Actions staging workflow | Careful |
| `.github/workflows/deploy-production.yml` | GitHub Actions production workflow | Careful |
| `scripts/release.sh` | Production release helper script | Safe |

## GitHub Configuration

### Secrets (org-level, already configured)

- `AWS_ACCESS_KEY_ID_STAGING` / `AWS_SECRET_ACCESS_KEY_STAGING` — used by staging workflow
- `AWS_ACCESS_KEY_ID_PROD` / `AWS_SECRET_ACCESS_KEY_PROD` — used by production workflow

These are set at the **CarEdge GitHub organization level** and inherited by all repos.

## Troubleshooting

### Deployment failed

1. Check CodeDeploy console for the deployment status and error message
2. SSM into the instance and check:
   - `/var/www/car-search-2/logs/` for app logs
   - `/var/log/aws/codedeploy-agent/` for CodeDeploy agent logs
   - `pm2 logs car-search-2` for runtime errors

### Health check failing

The ALB health check hits `/` on port 80. If it's failing:
1. SSM in and verify nginx is running: `systemctl status nginx`
2. Verify the app is running: `pm2 status`
3. Test locally: `curl localhost:3000`
4. Check nginx config: `cat /etc/nginx/conf.d/car-search-2.conf`

### Instance not receiving deployments

1. Verify the CodeDeploy agent is running: `systemctl status codedeploy-agent`
2. Check the instance is in the ASG and tagged correctly
3. Verify the IAM instance profile has S3 and CodeDeploy permissions

### Build failing on EC2

1. Check if `env.staging` exists in S3: `aws s3 ls s3://car-search-2-staging-secrets/`
2. SSM in and check if `.env.local` was downloaded: `ls -la /var/www/car-search-2/.env.local`
3. Check Node.js version: `node --version` (should be 20.x)
4. Check disk space: `df -h`
5. Check memory: `free -m` (build needs ~2GB, t2.small has 2GB)
