# Estágio 1: front-end Angular (dependências primeiro, depois o código)
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Estágio 2: backend TypeScript compilado para JS
FROM node:22-alpine AS server
WORKDIR /server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

# Imagem final: só o JS compilado e o front pronto, sem node_modules
FROM node:22-alpine
WORKDIR /app
COPY --from=server /server/dist ./dist
COPY --from=server /server/projects ./projects
COPY --from=web /web/dist/web/browser ./public
EXPOSE 3000
# Sem privilégios de root (os arquivos copiados são legíveis por qualquer usuário)
USER node
CMD ["node", "dist/server.js"]
