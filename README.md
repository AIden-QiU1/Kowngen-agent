This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### 方式一：Docker Compose 部署（推荐）

1. 创建 `.env.local` 文件并配置环境变量：

```env
MODEL_SCOPE_BASE_URL=your_api_base_url
MODEL_SCOPE_API_KEY=your_api_key
```

2. 启动应用：

```bash
docker-compose build
docker-compose up -d
```

3. 访问应用：[http://localhost:7860](http://localhost:7860)

4. 查看日志：

```bash
docker-compose logs -f
```

5. 停止应用：

```bash
docker-compose down
```

### 方式二：本地开发模式

运行开发服务器：

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

访问 [http://localhost:3000](http://localhost:3000) 查看应用。

可以通过修改 `app/page.tsx` 来编辑页面，文件会自动热更新。

本项目使用 [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) 自动优化和加载 [Geist](https://vercel.com/font) 字体。

### 方式三：Docker 直接部署

如果不使用 Docker Compose，也可以直接使用 Docker：

```bash
# 构建镜像
docker build -t knowgen-agent .

# 运行容器
docker run -p 7860:7860 \
  -e MODEL_SCOPE_BASE_URL=your_api_base_url \
  -e MODEL_SCOPE_API_KEY=your_api_key \
  knowgen-agent
```

## 环境变量说明

必需的环境变量：

- `MODEL_SCOPE_BASE_URL` - ModelScope API 地址
- `MODEL_SCOPE_API_KEY` - ModelScope API 密钥

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
