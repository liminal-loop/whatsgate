const { randomUUID } = require('node:crypto');

// Docker Desktop hardened setups can block Ryuk. Default to disabled unless explicitly overridden.
if (!process.env.TESTCONTAINERS_RYUK_DISABLED) {
  process.env.TESTCONTAINERS_RYUK_DISABLED = 'true';
}

// Use a deterministic session id for this Jest run so global teardown can remove leftovers.
if (!process.env.TESTCONTAINERS_SESSION_ID) {
  process.env.TESTCONTAINERS_SESSION_ID = `whatsgate-${process.pid}-${randomUUID()}`;
}
