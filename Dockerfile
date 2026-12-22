FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3080 DATA_DIR=/app/data
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build --chown=node:node /app/dist/ ./
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 3080
CMD ["node", "server.cjs"]
