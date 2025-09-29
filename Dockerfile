# ---------- Build Stage ----------
FROM node:22-slim AS builder

# Set working directory to project root
WORKDIR /arbas

# Install system dependencies
RUN apt-get update && apt-get install -y \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy package files and config
COPY package*.json ./
COPY drizzle.config.ts ./

# Install dependencies
RUN npm ci

# Copy project source
COPY app ./app
COPY lib ./lib
COPY components ./components
COPY public ./public
COPY tsconfig.json ./
COPY next.config.js ./
COPY postcss.config.js ./

# Create log folder outside app/
RUN mkdir -p docker-logs/npm && touch docker-logs/npm/test.log
RUN echo "Searching for test.log..." && find / -name test.log 2>/dev/null

# Build with verbose logging and capture errors
#RUN npm run build --loglevel verbose || cp /root/.npm/_logs/* docker-logs/npm/
RUN npm run build --loglevel verbose
RUN echo "Searching for .next..." && find / -type d -name .next 2>/dev/null

#RUN echo "Contents of .next after build:" && ls -la .next
# RUN echo "Checking app/.next:" && ls -la app/.next
# RUN echo "Checking /app/.next:" && ls -la /app/.next
# RUN echo "Checking arbas/.next:" && ls -la arbas/.next
# RUN echo "Checking /arbas/.next:" && ls -la /arbas/.next
RUN echo "Checking /arbas/app/.next:" && ls -la /arbas/app/.next

# ---------- Runtime Stage ----------
FROM node:22-slim AS runtime

# Install system dependencies
RUN apt-get update && apt-get install -y \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd --gid 1001 --system nodejs \
    && useradd --uid 1001 --system --gid nodejs rbas

# Set working directory to project root
WORKDIR /arbas

# Copy package files and config
COPY package*.json ./
COPY drizzle.config.ts ./

# Install production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy build artifacts from builder
COPY --from=builder --chown=rbas:nodejs .next .next
COPY --from=builder --chown=rbas:nodejs public public

# Security: Run as non-root
USER rbas

EXPOSE 3000

CMD ["node", "server.js"]

# Debug stage to extract logs even if build fails
FROM scratch AS debug
COPY --from=builder /arbas/docker-logs/npm /docker-logs/npm
