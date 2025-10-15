# 使用 Node.js 20 官方镜像
FROM node:20-alpine AS base

# 安装依赖阶段
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app


# 复制依赖文件
COPY package.json package-lock.json* ./
RUN npm install

# 构建阶段
FROM base AS builder
WORKDIR /app


# 从依赖阶段复制 node_modules
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 构建应用
RUN npm run build

# 运行阶段
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# 复制构建产物
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# 暴露端口 7860
EXPOSE 7860

# 设置端口环境变量
ENV PORT=7860
ENV HOSTNAME=0.0.0.0

# 启动应用
CMD ["node", "server.js"] 