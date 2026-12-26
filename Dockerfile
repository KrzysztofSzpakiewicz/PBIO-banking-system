# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS api-deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-bookworm-slim AS api
ENV NODE_ENV=production
WORKDIR /app/server
COPY --from=api-deps --chown=node:node /app/server/node_modules ./node_modules
COPY --chown=node:node server/ ./
COPY --chown=node:node db/ /app/db/
USER node
EXPOSE 4000
CMD ["npm", "start"]

FROM node:24-bookworm-slim AS web-deps
ARG APP=client
WORKDIR /app
COPY ${APP}/package.json ${APP}/package-lock.json ./
RUN npm ci

FROM node:24-bookworm-slim AS web-builder
ARG APP=client
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=web-deps /app/node_modules ./node_modules
COPY ${APP}/ ./
RUN rm -rf test && npm run build

FROM node:24-bookworm-slim AS web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=web-builder --chown=node:node /app/.next/standalone ./
COPY --from=web-builder --chown=node:node /app/.next/static ./.next/static
COPY --from=web-builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
