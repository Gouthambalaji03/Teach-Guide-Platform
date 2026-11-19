# ==========================================
# STAGE 1: Build Frontend (Vite + React)
# ==========================================
FROM node:20-bookworm-slim AS client-builder

WORKDIR /app/client

# Copy client dependency manifests
COPY client/package*.json client/tsconfig*.json ./

# Install client dependencies
RUN npm install

# Copy client source code
COPY client/ ./

# Build production static bundle to /app/client/dist
RUN npm run build

# ==========================================
# STAGE 2: Production Server & Runtime
# ==========================================
FROM node:20-bookworm-slim AS runner

# Set production environment
ENV NODE_ENV=production
ENV PORT=4000
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

WORKDIR /app

# Install system dependencies required by Playwright / Chromium for PDF generation
RUN apt-get update && apt-get install -y --no-install-recommends \
    wget \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    lsb-release \
    xdg-utils \
    && rm -rf /var/lib/apt/lists/*

# Copy server package manifests
COPY server/package*.json ./server/
COPY shared/ ./shared/

# Install server production dependencies
WORKDIR /app/server
RUN npm install --omit=dev

# Install only Chromium browser for Playwright PDF export
RUN npx playwright install chromium

WORKDIR /app

# Copy server source code
COPY server/ ./server/

# Copy built frontend assets from stage 1 into client/dist
COPY --from=client-builder /app/client/dist ./client/dist

# Ensure upload and export directories exist with write access
RUN mkdir -p /app/server/uploads /app/server/tmp/exports

# Expose port (Render automatically maps this via PORT env var)
EXPOSE 4000

# Start production server
CMD ["node", "server/src/server.js"]
