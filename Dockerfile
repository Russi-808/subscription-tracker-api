# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Generate Prisma 8 contract & compile NestJS
RUN npm run contract:emit
RUN npm run build

# Stage 2: Production runtime
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

# Copy compiled app, Prisma config, and migrations
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/migrations ./migrations
COPY --from=builder /app/src/prisma ./src/prisma

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db update && npm run start:prod"]
