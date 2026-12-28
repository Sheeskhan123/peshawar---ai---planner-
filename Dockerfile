# Multi-stage Cloud Run production image for Peshawar AI Planner
FROM node:22-alpine AS builder
WORKDIR /app

# Copy package manifests first for layer caching
COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm --prefix server install && npm --prefix client install

# Copy shared contracts, server, and client source
COPY shared ./shared
COPY server ./server
COPY client ./client

# Build TypeScript backend and Vite React frontend
RUN npm --prefix server run build && npm --prefix client run build

# Prune devDependencies for minimal runtime image
RUN npm --prefix server prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV GOOGLE_GENAI_USE_VERTEXAI=true
ENV GOOGLE_CLOUD_LOCATION=global

# Copy production server artifacts and static frontend bundle
COPY --from=builder /app/server/package.json ./server/package.json
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

# Ensure non-root writable data directory for ephemeral session store
RUN mkdir -p /app/server/data && chown -R node:node /app
USER node

EXPOSE 8080
CMD ["node", "server/dist/server/src/index.js"]
