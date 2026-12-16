FROM node:26-bookworm-slim@sha256:4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f AS web
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
CMD ["npm","run","dev"]
FROM web AS browser
RUN npx playwright install --with-deps chromium --only-shell
CMD ["npm","run","test:e2e"]
