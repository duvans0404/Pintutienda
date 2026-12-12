#!/bin/sh
set -eu

DATA_DIR="${DATA_DIR:-/data}"
SECRETS_FILE="$DATA_DIR/.secrets.env"

mkdir -p "$DATA_DIR"

if [ -z "${JWT_ACCESS_SECRET:-}" ] || [ -z "${JWT_REFRESH_SECRET:-}" ]; then
  if [ ! -f "$SECRETS_FILE" ]; then
    node -e '
      const fs = require("node:fs");
      const crypto = require("node:crypto");
      const access = crypto.randomBytes(48).toString("hex");
      const refresh = crypto.randomBytes(48).toString("hex");
      fs.writeFileSync(process.argv[1], `JWT_ACCESS_SECRET=${access}\nJWT_REFRESH_SECRET=${refresh}\n`, { mode: 0o600 });
    ' "$SECRETS_FILE"
  fi
  # shellcheck disable=SC1090
  . "$SECRETS_FILE"
  export JWT_ACCESS_SECRET JWT_REFRESH_SECRET
fi

exec "$@"
