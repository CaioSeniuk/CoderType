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
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=server /server/dist ./dist
COPY --from=server --chown=node:node /server/projects ./projects
COPY --from=web /web/dist/web/browser ./public
EXPOSE 3000
USER node
CMD ["node", "dist/server.js"]
