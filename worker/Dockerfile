# CanIShield scanner worker. Build from the repo root (the worker uses the
# packages/db and packages/zcash workspaces):
#   docker build -f worker/Dockerfile -t zecproof-worker .
#
# Debian (glibc), not Alpine: @ledgerhq/zcash-utils ships a linux-x64-gnu
# native binary (needs glibc 2.34+) and no musl build.
FROM node:24-bookworm-slim

# CA certificates: the native zcash-utils binary (Rust) reads the system trust
# store for TLS to lightwalletd/Zaino. The slim image ships without one, which
# shows up as "TLS config failed: transport error" on every endpoint.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Workspace manifests first, so the install layer is cached across code changes.
# npm ci needs every workspace listed in package-lock.json to be present.
COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/
COPY packages/zcash/package.json packages/zcash/
COPY keygen/package.json keygen/
COPY worker/package.json worker/
COPY web/package.json web/
# Only the worker's dependency tree (plus the db/zcash workspaces it uses).
# Dev dependencies stay for the build step below (esbuild comes with tsx).
RUN npm ci --workspace worker --no-audit --no-fund && npm cache clean --force

COPY packages/db packages/db
COPY packages/zcash packages/zcash
COPY worker worker

# Bundle the worker and its workspace packages into one plain JS file, so the
# running process is a single `node` with no TypeScript compiler in memory.
# npm packages stay external and load from node_modules as usual.
RUN cd worker && /app/node_modules/.bin/esbuild src/index.ts --bundle --platform=node --format=esm \
      --target=node22 --outfile=dist/index.mjs \
      --external:@grpc/* --external:@ledgerhq/* --external:@scure/* --external:@noble/* \
      --external:drizzle-orm --external:postgres \
      --banner:js="import{createRequire}from'module';const require=createRequire(import.meta.url);"

# Fail the build, not the deploy, if the native binary doesn't load here.
RUN node -e "require('@ledgerhq/zcash-utils').testDeriveKeys" >/dev/null

ENV NODE_ENV=production
# A hosted worker holds viewing keys only: it always uses the offline key pool,
# and refuses to start if a seed (WORKER_TEST_MNEMONIC) is in its environment.
# Mainnet still needs ZECPROOF_NETWORK=mainnet AND ZECPROOF_ALLOW_MAINNET=yes.
ENV ZECPROOF_KEY_SOURCE=pool

USER node
WORKDIR /app/worker
# node directly (not npm start) so SIGTERM reaches the process on redeploys.
CMD ["node", "dist/index.mjs"]
