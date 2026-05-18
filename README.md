# WhatsGate — WhatsApp Gateway for Automation

An open-source, event-driven WhatsApp API gateway built for reliable, independent messaging infrastructure.

[![CI](https://github.com/liminal-loop/whatsgate/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/liminal-loop/whatsgate/actions/workflows/ci.yml)
[![Dependabot Updates](https://github.com/liminal-loop/whatsgate/actions/workflows/dependabot/dependabot-updates/badge.svg)](https://github.com/liminal-loop/whatsgate/actions/workflows/dependabot/dependabot-updates)
[![Release](https://github.com/liminal-loop/whatsgate/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/liminal-loop/whatsgate/actions/workflows/release.yml)

## 1. Why WhatsGate?

**WhatsGate** provides developers with absolute control over their WhatsApp communication flow. Avoid expensive third-party APIs, vendor lock-in, and restrictive paywalls with a self-hosted, modular gateway tailored for modern development stacks.

## 2. Key Features

| Feature | Description |
| :--- | :--- |
| **REST API** | Fully-featured HTTP endpoints to programmatically manage your WhatsApp client. |
| **Multi-Session** | Run, scale, and isolate multiple WhatsApp accounts simultaneously. |
| **Webhooks** | Deliver real-time message events securely to your backend via HMAC signatures. |
| **API Key Authentication** | Secure your service layers with customizable API keys. |
| **Swagger Documentation** | Built-in interactive sandbox to test endpoints instantly. |

## 3. Quick Start

### 3.1 Clone & Install

```bash
git clone [https://github.com/liminal-loop/whatsgate.git](https://github.com/liminal-loop/whatsgate.git)
cd whatsgate
npm ci
```

### 3.2 Configure Environment

```bash
cp .env.example .env
```

**Note:** Open `.env` in your editor to match your environment settings. For initial setup/v1 initialization, ensure `DATABASE_SYNCHRONIZE=true`.

### 3.3 Run the Development Server

```bash
npm run start:dev
```

Access:
- API: http://localhost:2785/api
- Swagger: http://localhost:2785/api/docs

**NOTE** WhatsGate generates a cryptographically-random API key on first run and prints it to the application log. Retrieve it from the startup output or create additional keys via the API.

## 4. Production Deployment

WhatsGate runs seamlessly as a standard Node.js application across bare-metal environments, VMs, or container hosts.

```bash
git clone [https://github.com/liminal-loop/whatsgate.git](https://github.com/liminal-loop/whatsgate.git)
cd whatsgate
npm ci

# Configure environment variables
cp .env.example .env
# Set NODE_ENV=production, database configurations, and API_MASTER_KEY

# Build and start production bundle
npm run build
node dist/main
```

## 5. API Examples

### 5.1 Create a Session

```bash
curl -X POST http://localhost:2785/api/sessions \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_API_KEY" \
  -d '{"name": "my-bot"}'
```

### 5.2 Start Session & Fetch QR Code

```bash
# Initialize the background session
curl -X POST http://localhost:2785/api/sessions/{sessionId}/start \
  -H "X-API-Key: YOUR_API_KEY"

# Retrieve the QR string/image to link your device
curl http://localhost:2785/api/sessions/{sessionId}/qr \
  -H "X-API-Key: YOUR_API_KEY"
```

### 5.3 Send a Text Message

```bash
curl -X POST http://localhost:2785/api/sessions/{sessionId}/messages/send-text \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_API_KEY" \
  -d '{
    "chatId": "628123456789@c.us",
    "text": "Hello from WhatsGate!"
  }'
```

### 5.4 Register Webhook Handlers

```bash
curl -X POST http://localhost:2785/api/sessions/{sessionId}/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_API_KEY" \
  -d '{
    "url": "[https://your-server.com/webhook](https://your-server.com/webhook)",
    "events": ["message.received", "session.status"],
    "secret": "your-hmac-secret"
  }'
```

## 6. Documentation

For deep dives into architectural patterns, event listeners, and advanced environment configurations, visit the internal documentation folder: `docs/`.

## 6.1 npm Artifact (GitHub Packages)

The project publishes npm artifacts to GitHub Packages:

- stable release artifact on release tags (`v*`)
- development artifact from `develop` branch (`dev` dist-tag)

Package scope is derived from the GitHub repository owner.

1. Create a personal access token with package read permissions.
2. Configure npm auth:

```bash
echo "//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN" >> ~/.npmrc
```

3. Install the stable package:

```bash
npm install @<repo-owner>/whatsgate
```

4. Install the latest dev package:

```bash
npm install @<repo-owner>/whatsgate@dev
```

## 7. Contributing

We value open-source contributions! To add a feature or report a bug:

1. Checkout the repository: `git checkout https://github.com/liminal-loop/whatsgate.git`
2. Spin up a new branch: `git branch feature/amazing-feature`
3. Commit your changes: `git commit -m 'feat: add amazing feature'`
4. Push upstream `git push origin feature/amazing-feature`
5. Open a Pull Request against our `main` branch.

## 8. License

Distributed under the **MIT License**. Free for private, commercial, and educational use.

See [LICENSE](./LICENSE) for details.
