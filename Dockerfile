FROM node:22-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci --ignore-scripts
COPY web/ ./
RUN npm run build

FROM node:22-alpine AS server
WORKDIR /server
COPY server/package*.json ./
RUN npm ci --ignore-scripts
COPY server/ ./
RUN npm run build && npm prune --omit=dev

FROM alpine:3.22
RUN apk add --no-cache nodejs && adduser -D node
WORKDIR /app
RUN mkdir imported && chown node:node imported
COPY --from=server /server/node_modules ./node_modules
COPY --from=server /server/dist ./dist
COPY --from=server /server/projects ./projects
COPY --from=web /web/dist/web/browser ./public
EXPOSE 3000
USER node
CMD ["node", "dist/server.js"]
