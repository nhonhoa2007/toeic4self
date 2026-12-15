FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

# Lệnh quản trị tách khỏi máy chủ HTTP. Không tải gói khi chạy.
FROM dependencies AS ops
COPY scripts/operations.ts ./scripts/
COPY sql/participation.sql ./sql/
ENV NODE_ENV=production
USER node
ENTRYPOINT ["node", "--import", "tsx", "scripts/operations.ts"]

FROM dependencies AS builder
COPY tsconfig.json next.config.ts ./
COPY src ./src
RUN pnpm build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3   CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
