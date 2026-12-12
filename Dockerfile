# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS frontend-builder
WORKDIR /app/DesktopApp

ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1

COPY DesktopApp/package.json DesktopApp/package-lock.json ./
RUN npm ci

COPY DesktopApp/angular.json DesktopApp/tsconfig.json DesktopApp/tsconfig.app.json ./
COPY DesktopApp/public ./public
COPY DesktopApp/src ./src

RUN npx ng build --configuration=production


FROM node:22-bookworm-slim AS backend-builder
WORKDIR /app/Backend

COPY Backend/package.json Backend/package-lock.json ./
RUN npm ci

COPY Backend/tsconfig.json ./
COPY Backend/src ./src

RUN npm run build && npm prune --omit=dev


FROM node:22-bookworm-slim AS runtime
WORKDIR /app/Backend

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DESKTOP_MODE=true \
    CLIENT_ORIGIN=http://localhost:3000 \
    DATABASE_STORAGE=/data/pintu-rueda.sqlite \
    WEB_DIST_DIR=/app/public

COPY --from=backend-builder /app/Backend/package.json ./package.json
COPY --from=backend-builder /app/Backend/node_modules ./node_modules
COPY --from=backend-builder /app/Backend/dist ./dist
COPY --from=frontend-builder /app/DesktopApp/dist/pintutienda-desktop/browser /app/public
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN chmod +x /usr/local/bin/docker-entrypoint.sh && mkdir -p /data

VOLUME ["/data"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "dist/index.js"]
