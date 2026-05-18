# 14 - Migration Guide

## 14.1 Overview

This document provides a comprehensive guide for migrating WhatsGate across versions and environments.

```mermaid
flowchart TB
    subgraph Migration Types
        VER[Version Upgrade]
        ENV[Environment Migration]
        STORE[Storage Migration]
    end

    subgraph Targets
        VER --> MINOR[Minor Upgrade]
        VER --> MAJOR[Major Upgrade]
        ENV --> DEV[Dev â†’ Staging]
        ENV --> PROD[Staging â†’ Production]
        STORE --> S3[Local â†’ S3/MinIO]
    end
```

> [!NOTE]
> WhatsGate uses **PostgreSQL exclusively**. There is no SQLite support and no SQLite-to-PostgreSQL migration path.

## 14.2 Pre-Migration Checklist

### Universal Checklist

```markdown
## Pre-Migration Checklist

### Backup

- [ ] Database backup completed
- [ ] Session auth files backed up (.wwebjs_auth/)
- [ ] Environment variables documented
- [ ] Data directory backup completed (if applicable)

### Documentation

- [ ] Current version documented
- [ ] Active sessions list exported
- [ ] Webhook configurations exported
- [ ] API keys documented

### Communication

- [ ] Maintenance window scheduled
- [ ] Users notified
- [ ] Rollback plan prepared
- [ ] Support team briefed

### Verification

- [ ] Target environment ready
- [ ] Network connectivity tested
- [ ] Disk space sufficient (2x current size)
- [ ] New version tested in staging
```

## 14.3 Storage Migration (Local â†” S3/MinIO)

WhatsGate supports migrating media files between local filesystem and S3-compatible storage backends.

### When to Migrate Storage

| Condition              | Local Storage OK | Migrate to S3/MinIO |
| ---------------------- | ---------------- | ------------------- |
| Single node            | âœ…               | Optional            |
| Horizontal scaling     | âŒ               | Required            |
| Media files > 10 GB    | âš ï¸ Manage disk   | Recommended         |
| Multi-region access    | âŒ               | Required            |

### Migration Steps

```bash
# Step 1: Check current storage configuration
cat data/.env.generated | grep STORAGE_TYPE

# Step 2: Update .env to use S3/MinIO
STORAGE_TYPE=s3
S3_BUCKET=whatsgate-media
S3_REGION=us-east-1
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
# Optional: for MinIO
S3_ENDPOINT=http://minio:9000

# Step 3: Restart WhatsGate with new config
sudo systemctl restart whatsgate

# Step 4: Manually copy existing media files to S3/MinIO
# Using the AWS CLI or MinIO Client (mc)
aws s3 sync ./data/media s3://whatsgate-media/
# or
mc mirror ./data/media myminio/whatsgate-media/
```

### Redis Migration (Cache)

Redis in WhatsGate caches data with TTL-based expiration. Cache data is ephemeral and automatically regenerates from the database.

```bash
# Switch from no cache to Redis
REDIS_ENABLED=true
REDIS_HOST=your-redis-host.com
REDIS_PORT=6379
REDIS_PASSWORD=optional
```

| Scenario               | Notes                          |
| ---------------------- | ------------------------------ |
| Enable Redis           | Config change only             |
| Disable Redis          | App uses memory fallback       |
| Switch Redis instances | Cache rebuilds automatically   |

### BullMQ (Queue) Migration

BullMQ stores job data in Redis. When switching Redis instances, pending jobs may be lost.

```bash
# Step 1: Check queue status
# Visit: http://localhost:2785/admin/queues
# Wait for MESSAGE and WEBHOOK queues to be empty

# Step 2: Change Redis configuration in .env
REDIS_HOST=new-redis-host.com

# Step 3: Restart application
sudo systemctl restart whatsgate
```

> [!WARNING]
> Always drain the MESSAGE and WEBHOOK queues before switching Redis instances to prevent job loss.

## 14.4 Session Auth State Transfer

### Understanding Session Auth

```
Session Auth Structure:
.wwebjs_auth/
â”œâ”€â”€ session-{sessionId}/
â”‚   â”œâ”€â”€ Default/
â”‚   â”‚   â”œâ”€â”€ IndexedDB/
â”‚   â”‚   â”œâ”€â”€ Local Storage/
â”‚   â”‚   â””â”€â”€ Session Storage/
â”‚   â””â”€â”€ ... (Chrome profile data)
```

### Transfer Methods

#### Method 1: Direct File Copy (Same Host)

```bash
#!/bin/bash
# transfer-session.sh

SOURCE_DIR="/old-server/data/.wwebjs_auth"
TARGET_DIR="/new-server/data/.wwebjs_auth"
SESSION_ID=$1

if [ -z "$SESSION_ID" ]; then
    echo "Usage: ./transfer-session.sh <session-id>"
    exit 1
fi

# Stop both instances
echo "â¹ï¸ Stopping services..."
ssh old-server "sudo systemctl stop whatsgate"
ssh new-server "sudo systemctl stop whatsgate"

# Copy session data
echo "ðŸ“¦ Copying session data..."
rsync -avz --progress \
    "old-server:${SOURCE_DIR}/session-${SESSION_ID}/" \
    "${TARGET_DIR}/session-${SESSION_ID}/"

# Copy database record via PostgreSQL dump
echo "ðŸ“„ Exporting session record..."
ssh old-server "psql -U whatsgate -d whatsgate \
    -c \"COPY (SELECT * FROM sessions WHERE id='${SESSION_ID}') TO STDOUT WITH CSV HEADER\"" \
    > session_record.csv

# Import to new database
echo "ðŸ“¥ Importing session record..."
scp session_record.csv new-server:/tmp/session_record.csv
ssh new-server "psql -U whatsgate -d whatsgate \
    -c \"\COPY sessions FROM '/tmp/session_record.csv' WITH CSV HEADER ON CONFLICT DO NOTHING\""

# Start new server
echo "â–¶ï¸ Starting new server..."
ssh new-server "sudo systemctl restart whatsgate"

echo "âœ… Session ${SESSION_ID} transferred successfully"
```

#### Method 2: Export/Import via API

```typescript
// Export session from old server
// GET /api/sessions/{id}/export

interface SessionExport {
  session: {
    id: string;
    name: string;
    phoneNumber: string;
    status: string;
    config: object;
  };
  authData: string; // Base64 encoded tar.gz of auth folder
  webhooks: WebhookConfig[];
  contacts: Contact[];
}

// api/sessions/export.controller.ts
@Get(':id/export')
@UseGuards(ApiKeyGuard)
async exportSession(@Param('id') id: string): Promise<SessionExport> {
  const session = await this.sessionService.findOne(id);

  // Create tar.gz of auth folder
  const authPath = path.join(this.authDir, `session-${id}`);
  const tarBuffer = await this.createTarGz(authPath);

  return {
    session: {
      id: session.id,
      name: session.name,
      phoneNumber: session.phoneNumber,
      status: 'exported',
      config: session.config,
    },
    authData: tarBuffer.toString('base64'),
    webhooks: await this.webhookService.findBySession(id),
    contacts: await this.contactService.findBySession(id),
  };
}

// Import session to new server
// POST /api/sessions/import

@Post('import')
@UseGuards(ApiKeyGuard)
async importSession(@Body() data: SessionExport): Promise<Session> {
  // 1. Create session record
  const session = await this.sessionService.create({
    id: data.session.id,
    name: data.session.name,
    config: data.session.config,
  });

  // 2. Extract auth data
  const authBuffer = Buffer.from(data.authData, 'base64');
  const authPath = path.join(this.authDir, `session-${session.id}`);
  await this.extractTarGz(authBuffer, authPath);

  // 3. Import webhooks
  for (const webhook of data.webhooks) {
    await this.webhookService.create({
      ...webhook,
      sessionId: session.id,
    });
  }

  // 4. Import contacts
  for (const contact of data.contacts) {
    await this.contactService.create({
      ...contact,
      sessionId: session.id,
    });
  }

  // 5. Initialize session (will use existing auth)
  await this.whatsappService.initSession(session.id);

  return session;
}
```

### Bulk Session Transfer

```typescript
// scripts/bulk-transfer-sessions.ts

interface TransferConfig {
  sourceUrl: string;
  sourceApiKey: string;
  targetUrl: string;
  targetApiKey: string;
  sessionIds: string[] | 'all';
}

async function bulkTransferSessions(config: TransferConfig): Promise<void> {
  const axios = require('axios');

  // Get session list
  let sessionIds = config.sessionIds;
  if (sessionIds === 'all') {
    const response = await axios.get(`${config.sourceUrl}/api/sessions`, {
      headers: { 'X-API-Key': config.sourceApiKey },
    });
    sessionIds = response.data.map((s: any) => s.id);
  }

  console.log(`ðŸ“‹ Transferring ${sessionIds.length} sessions...`);

  for (const sessionId of sessionIds) {
    try {
      console.log(`\nðŸ”„ Processing session: ${sessionId}`);

      // 1. Stop session on source
      await axios.post(
        `${config.sourceUrl}/api/sessions/${sessionId}/stop`,
        {},
        { headers: { 'X-API-Key': config.sourceApiKey } },
      );

      // 2. Export from source
      const exportResponse = await axios.get(`${config.sourceUrl}/api/sessions/${sessionId}/export`, {
        headers: { 'X-API-Key': config.sourceApiKey },
      });

      // 3. Import to target
      await axios.post(`${config.targetUrl}/api/sessions/import`, exportResponse.data, {
        headers: { 'X-API-Key': config.targetApiKey },
      });

      console.log(`âœ… Session ${sessionId} transferred`);
    } catch (error: any) {
      console.error(`âŒ Failed to transfer ${sessionId}: ${error.message}`);
    }
  }
}
```

## 14.5 Version Upgrade Guide

### Upgrade Matrix

```mermaid
flowchart LR
    V01[v0.1.x] -->|Direct| V02[v0.2.x]
    V02 -->|Direct| V10[v1.0.x]
    V01 -->|"Via v0.2"| V10
    V10 -->|Direct| V11[v1.1.x]
    V11 -->|Direct| V12[v1.2.x]
```

| From   | To     | Migration Type            | Downtime  |
| ------ | ------ | ------------------------- | --------- |
| v0.1.x | v0.2.x | Schema migration          | 5-10 min  |
| v0.2.x | v1.0.x | Schema + Config migration | 10-15 min |
| v0.1.x | v1.0.x | Must go via v0.2.x        | 15-25 min |
| v1.x   | v1.y   | Usually automatic         | < 5 min   |

### v0.1 â†’ v0.2 Migration

#### Breaking Changes in v0.2

```yaml
breaking_changes:
  api:
    - path: /api/session â†’ /api/sessions (plural)
    - path: /api/send â†’ /api/sessions/{id}/messages
    - auth: Basic Auth â†’ API Key

  config:
    - DATABASE_PATH â†’ DATABASE_URL (for PostgreSQL)
    - WEBHOOK_URL â†’ Managed via API

  database:
    - New tables: api_keys, webhook_logs
    - Modified: sessions (added config JSON column)
    - Modified: messages (added metadata column)
```

#### Migration Steps

```bash
#!/bin/bash
# upgrade-v01-to-v02.sh

set -e

echo "ðŸš€ Upgrading WhatsGate v0.1.x â†’ v0.2.x"

# 1. Backup
echo "ðŸ“¦ Creating backup..."
BACKUP_DIR="./backups/v01-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp -r ./data "$BACKUP_DIR/"
cp .env "$BACKUP_DIR/"

# 2. Stop current version
echo "â¹ï¸ Stopping v0.1..."
sudo systemctl stop whatsgate

# 3. Run database migrations
echo "ðŸ”„ Running migrations..."

  -e DATABASE_HOST=${DATABASE_HOST:-localhost} \
  -e DATABASE_PORT=${DATABASE_PORT:-5432} \
  -e DATABASE_NAME=${DATABASE_NAME:-whatsgate} \
  -e DATABASE_USERNAME=${DATABASE_USERNAME:-whatsgate} \
  -e DATABASE_PASSWORD=${DATABASE_PASSWORD} \
  ghcr.io/rmyndharis/whatsgate:0.2.0 \
  npm run migration:run

# 4. Migrate configuration
echo "âš™ï¸ Migrating configuration..."
cat > .env.new << 'EOF'
# WhatsGate v0.2.x Configuration

# Database (PostgreSQL required)
DATABASE_HOST=${DATABASE_HOST:-localhost}
DATABASE_PORT=${DATABASE_PORT:-5432}
DATABASE_NAME=${DATABASE_NAME:-whatsgate}
DATABASE_USERNAME=${DATABASE_USERNAME:-whatsgate}
DATABASE_PASSWORD=${DATABASE_PASSWORD}

# New in v0.2: API Key Authentication
API_KEY_ENABLED=true

# Webhook (now managed via API, but can set default)
DEFAULT_WEBHOOK_URL=${WEBHOOK_URL:-}

# Other settings migrated from v0.1
NODE_ENV=${NODE_ENV:-production}
PORT=${PORT:-3000}
LOG_LEVEL=${LOG_LEVEL:-info}
EOF

# Merge with existing .env
source .env
envsubst < .env.new > .env.migrated
mv .env.migrated .env
rm .env.new

# 5. Start new version
echo "â–¶ï¸ Starting v0.2..."
git pull --ff-only
sudo systemctl restart whatsgate

# 6. Wait for health
echo "â³ Waiting for health check..."
sleep 10
curl -f http://localhost:2785/health || exit 1

# 7. Create API key for existing integrations
echo "ðŸ”‘ Creating API key..."
 npm run cli -- create-api-key --name "migrated-key"

echo "âœ… Upgrade complete!"
echo ""
echo "âš ï¸ IMPORTANT: Update your API clients:"
echo "  - Change /api/session to /api/sessions"
echo "  - Change /api/send to /api/sessions/{id}/messages"
echo "  - Add X-API-Key header to all requests"
```

### v0.2 â†’ v1.0 Migration

#### Breaking Changes in v1.0

```yaml
breaking_changes:
  api:
    - Groups API restructured
    - Webhook payload format v2
    - Rate limiting enforced

  config:
    - ENGINE_TYPE required (default: whatsapp-web.js)
    - STORAGE_ADAPTER required (default: local)

  database:
    - New tables: groups, group_participants, channels
    - sessions.status enum expanded
```

#### Migration Steps

```bash
#!/bin/bash
# upgrade-v02-to-v10.sh

set -e

echo "ðŸš€ Upgrading WhatsGate v0.2.x â†’ v1.0.0"

# Pre-flight checks
CURRENT_VERSION=$(node -p "require('./package.json').version")
echo "Current version: $CURRENT_VERSION"

# 1. Comprehensive backup
echo "ðŸ“¦ Creating comprehensive backup..."
BACKUP_DIR="./backups/v02-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Backup database
if [ "$DATABASE_ADAPTER" = "postgresql" ]; then
  pg_dump $DATABASE_URL > "$BACKUP_DIR/database.sql"
else
  cp ./data/whatsgate.db "$BACKUP_DIR/"
fi

# Backup auth sessions
cp -r ./data/.wwebjs_auth "$BACKUP_DIR/"

# Backup config
cp .env "$BACKUP_DIR/"
cp .env "$BACKUP_DIR/"

# 2. Export webhook configurations (per session, new format in v1.0)
echo "ðŸ“¤ Exporting webhooks..."
for sessionId in $(curl -s -H "X-API-Key: $API_KEY" \
  http://localhost:2785/api/sessions | jq -r '.data[].id'); do
  curl -s -H "X-API-Key: $API_KEY" \
    "http://localhost:2785/api/sessions/${sessionId}/webhooks" \
    > "$BACKUP_DIR/webhooks_${sessionId}.json"
done

# 3. Stop services
echo "â¹ï¸ Stopping v0.2..."
sudo systemctl stop whatsgate

# 4. Update configuration
echo "âš™ï¸ Updating configuration..."
cat >> .env << 'EOF'

# New in v1.0
ENGINE_TYPE=whatsapp-web.js
STORAGE_ADAPTER=local
CACHE_ADAPTER=memory

# Webhook v2 format (recommended)
WEBHOOK_VERSION=2
EOF

# 5. Run database migrations
echo "ðŸ”„ Running migrations..."

  -v $(pwd)/data:/app/data \
  --env-file .env \
  ghcr.io/rmyndharis/whatsgate:1.0.0 \
  npm run migration:run

# 6. Migrate webhooks to new format
echo "ðŸ”„ Migrating webhooks..."

  -v $(pwd)/data:/app/data \
  -v "$BACKUP_DIR/webhooks.json:/tmp/webhooks.json" \
  --env-file .env \
  ghcr.io/rmyndharis/whatsgate:1.0.0 \
  npm run cli -- migrate-webhooks /tmp/webhooks.json

# 7. Start new version
echo "â–¶ï¸ Starting v1.0..."
sed -i 's/:0.2./:1.0./g' .env and service manager config
git pull --ff-only
sudo systemctl restart whatsgate

# 8. Health check
echo "â³ Waiting for health check..."
for i in {1..30}; do
  if curl -sf http://localhost:2785/health > /dev/null; then
    echo "âœ… Health check passed"
    break
  fi
  sleep 2
done

# 9. Verify sessions
echo "ðŸ” Verifying sessions..."
curl -s -H "X-API-Key: $API_KEY" \
  http://localhost:2785/api/sessions | jq '.[] | {id, status}'

echo ""
echo "âœ… Upgrade to v1.0.0 complete!"
echo ""
echo "ðŸ“ Post-upgrade tasks:"
echo "  1. Update webhook consumers for v2 payload format"
echo "  2. Test all active sessions"
echo "  3. Review new rate limits"
echo "  4. Check Groups API if used"
```

## 14.6 Rollback Procedures

### Quick Rollback (< 24 hours)

```bash
#!/bin/bash
# rollback.sh

BACKUP_DIR=$1
TARGET_VERSION=$2

if [ -z "$BACKUP_DIR" ] || [ -z "$TARGET_VERSION" ]; then
    echo "Usage: ./rollback.sh <backup-dir> <target-version>"
    echo "Example: ./rollback.sh ./backups/v02-20260215-120000 0.2.0"
    exit 1
fi

echo "ðŸ”„ Rolling back to v${TARGET_VERSION}..."

# 1. Stop current
sudo systemctl stop whatsgate

# 2. Restore database
echo "ðŸ“¥ Restoring database..."
if [ -f "$BACKUP_DIR/database.sql" ]; then
    psql $DATABASE_URL < "$BACKUP_DIR/database.sql"
fi

# 3. Restore auth sessions
echo "ðŸ“¥ Restoring auth sessions..."
rm -rf ./data/.wwebjs_auth
cp -r "$BACKUP_DIR/.wwebjs_auth" ./data/

# 4. Restore configuration
echo "ðŸ“¥ Restoring configuration..."
cp "$BACKUP_DIR/.env" .
cp "$BACKUP_DIR/.env and service manager config" .

# 5. Start old version
echo "â–¶ï¸ Starting v${TARGET_VERSION}..."
git pull --ff-only
sudo systemctl restart whatsgate

# 6. Verify
sleep 10
curl -f http://localhost:2785/health && echo "âœ… Rollback successful"
```

### Rollback Decision Tree

```mermaid
flowchart TD
    A[Issue Detected] --> B{Severity?}
    B -->|Critical| C[Immediate Rollback]
    B -->|High| D{Fix Available?}
    B -->|Medium| E{Can Wait?}

    D -->|Yes| F[Apply Hotfix]
    D -->|No| C

    E -->|Yes| G[Schedule Fix]
    E -->|No| D

    C --> H{Backup Age?}
    H -->|< 24h| I[Full Rollback]
    H -->|> 24h| J[Partial Rollback + Data Merge]

    F --> K[Monitor]
    I --> K
    J --> K
    G --> K
```

## 14.7 Environment Migration

### Development â†’ Staging

```yaml
# environments/staging.yml
migration:
  source: development
  target: staging

  steps:
    - name: Export sessions (anonymized)
      command: |
        npm run cli -- export-sessions \
          --anonymize \
          --output /tmp/sessions-staging.json

    - name: Reset database
      command: |
        npm run migration:fresh

    - name: Import test sessions
      command: |
        npm run cli -- import-sessions /tmp/sessions-staging.json

    - name: Configure staging webhooks
      command: |
        npm run cli -- set-webhook \
          --url https://staging-webhook.example.com/whatsgate \
          --events message,status

    - name: Set staging limits
      command: |
        npm run cli -- set-limits \
          --max-sessions 10 \
          --rate-limit 100/min
```

### Staging â†’ Production

```yaml
# environments/production.yml
migration:
  source: staging
  target: production

  pre_checks:
    - name: Staging tests passed
      command: npm run test:e2e -- --tag staging
      required: true

    - name: Performance benchmarks
      command: npm run benchmark
      threshold: 'p99 < 500ms'

    - name: Security scan
      command: npm audit --production
      required: true

  steps:
    - name: Blue-green deployment
      type: blue-green
      config:
        health_check: /health
        switch_after: 60s
        rollback_on_error: true

    - name: Gradual traffic shift
      type: canary
      config:
        initial_percentage: 10
        increment: 10
        interval: 5m
        success_threshold: 99%
```

## 14.8 Data Export/Import

### Full Export

```typescript
// scripts/full-export.ts

interface ExportOptions {
  outputDir: string;
  includeMedia: boolean;
  includeLogs: boolean;
  compress: boolean;
}

async function fullExport(options: ExportOptions): Promise<void> {
  const fs = require('fs-extra');
  const archiver = require('archiver');

  const exportDir = path.join(options.outputDir, `export-${Date.now()}`);
  await fs.ensureDir(exportDir);

  // 1. Export database tables
  console.log('ðŸ“Š Exporting database...');
  const tables = ['sessions', 'messages', 'contacts', 'webhooks', 'api_keys'];

  for (const table of tables) {
    const data = await db.query(`SELECT * FROM ${table}`);
    await fs.writeJson(path.join(exportDir, `${table}.json`), data, { spaces: 2 });
  }

  // 2. Export auth sessions
  console.log('ðŸ” Exporting auth sessions...');
  await fs.copy('./data/.wwebjs_auth', path.join(exportDir, 'auth'));

  // 3. Export media (optional)
  if (options.includeMedia) {
    console.log('ðŸ“ Exporting media files...');
    await fs.copy('./data/media', path.join(exportDir, 'media'));
  }

  // 4. Export logs (optional)
  if (options.includeLogs) {
    console.log('ðŸ“ Exporting logs...');
    await fs.copy('./logs', path.join(exportDir, 'logs'));
  }

  // 5. Export configuration (sanitized)
  console.log('âš™ï¸ Exporting configuration...');
  const config = {
    version: process.env.npm_package_version,
    exportedAt: new Date().toISOString(),
    settings: {
      DATABASE_ADAPTER: process.env.DATABASE_ADAPTER,
      STORAGE_ADAPTER: process.env.STORAGE_ADAPTER,
      ENGINE_TYPE: process.env.ENGINE_TYPE,
    },
  };
  await fs.writeJson(path.join(exportDir, 'config.json'), config, { spaces: 2 });

  // 6. Compress (optional)
  if (options.compress) {
    console.log('ðŸ—œï¸ Compressing export...');
    const output = fs.createWriteStream(`${exportDir}.tar.gz`);
    const archive = archiver('tar', { gzip: true });

    archive.pipe(output);
    archive.directory(exportDir, false);
    await archive.finalize();

    await fs.remove(exportDir);
    console.log(`âœ… Export complete: ${exportDir}.tar.gz`);
  } else {
    console.log(`âœ… Export complete: ${exportDir}`);
  }
}
```

### Full Import

```typescript
// scripts/full-import.ts

interface ImportOptions {
  inputPath: string;
  mergeStrategy: 'replace' | 'merge' | 'skip-existing';
  dryRun: boolean;
}

async function fullImport(options: ImportOptions): Promise<void> {
  const fs = require('fs-extra');
  const tar = require('tar');

  let importDir = options.inputPath;

  // Extract if compressed
  if (options.inputPath.endsWith('.tar.gz')) {
    importDir = options.inputPath.replace('.tar.gz', '-extracted');
    await tar.extract({
      file: options.inputPath,
      cwd: importDir,
    });
  }

  // Validate export
  const configPath = path.join(importDir, 'config.json');
  if (!(await fs.pathExists(configPath))) {
    throw new Error('Invalid export: config.json not found');
  }

  const exportConfig = await fs.readJson(configPath);
  console.log(`ðŸ“¦ Importing from v${exportConfig.version}`);
  console.log(`ðŸ“… Exported at: ${exportConfig.exportedAt}`);

  if (options.dryRun) {
    console.log('ðŸ” DRY RUN - No changes will be made');
  }

  // Import order matters (foreign keys)
  const importOrder = ['sessions', 'api_keys', 'webhooks', 'contacts', 'messages'];

  for (const table of importOrder) {
    const dataPath = path.join(importDir, `${table}.json`);
    if (!(await fs.pathExists(dataPath))) continue;

    const data = await fs.readJson(dataPath);
    console.log(`ðŸ“¥ Importing ${table}: ${data.length} records`);

    if (!options.dryRun) {
      await importTable(table, data, options.mergeStrategy);
    }
  }

  // Import auth sessions
  const authPath = path.join(importDir, 'auth');
  if (await fs.pathExists(authPath)) {
    console.log('ðŸ” Importing auth sessions...');
    if (!options.dryRun) {
      await fs.copy(authPath, './data/.wwebjs_auth', {
        overwrite: options.mergeStrategy === 'replace',
      });
    }
  }

  console.log('âœ… Import complete');
}
```

## 14.9 Troubleshooting Migration Issues

### Common Issues

| Issue                    | Cause                  | Solution                     |
| ------------------------ | ---------------------- | ---------------------------- |
| Session not reconnecting | Auth data corrupted    | Re-scan QR code              |
| Foreign key errors       | Wrong import order     | Use provided import order    |
| Duplicate key errors     | Existing data conflict | Use merge strategy           |
| Permission denied        | File ownership         | `chown -R 1000:1000 ./data`  |
| Out of memory            | Large export           | Increase host memory limit   |

### Debug Commands

```bash
# Check database integrity (PostgreSQL)
psql -U whatsgate -d whatsgate -c "SELECT count(*) FROM sessions;"

# Verify auth session files
ls -la ./data/sessions/

# Verify PostgreSQL connection
psql $DATABASE_URL -c "SELECT version();"

# Check migration status
npm run migration:status

# Force re-run specific migration
npm run migration:run -- --name CreateApiKeysTable
```

---

<div align="center">

[â† 13 - Horizontal Scaling Guide](./13-horizontal-scaling.md) Â· [Documentation Index](./README.md) Â· [Next: 16 - Risk Management â†’](./16-risk-management.md)

</div>

