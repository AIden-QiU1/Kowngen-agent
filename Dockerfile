# 使用 Node.js 20 官方镜像（使用国内镜像加速）
# 可选方案：使用 dockerproxy 镜像代理
FROM docker.m.daocloud.io/library/node:20-alpine AS base
# 或者使用阿里云镜像（取消下面一行的注释）
# FROM registry.cn-hangzhou.aliyuncs.com/acs/node:20-alpine AS base

# 安装依赖阶段
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# 配置 npm 使用淘宝镜像加速
# RUN npm config set registry https://registry.npmmirror.com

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
COPY --from=builder /app/templates ./templates

# 在运行阶段为模板安装依赖，确保容器内存在 node_modules
# RUN cd templates/my-react-app && npm install

# 暴露端口 7860
EXPOSE 7860

# 设置端口环境变量
ENV PORT=7860
ENV HOSTNAME=0.0.0.0

# 启动应用
CMD ["node", "server.js"] 