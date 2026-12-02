FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5173 \
    TROVE_CONFIG=/var/lib/trove/ai.json

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js index.html styles.css ./
COPY server/ ./server/
COPY js/ ./js/

RUN install -d -o node -g node -m 0750 /var/lib/trove
USER node

EXPOSE 5173
HEALTHCHECK --interval=10s --timeout=3s --start-period=3s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/api/storage').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

CMD ["node", "server.js"]
