This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### 方式一：Docker Compose 部署（推荐）

1. 创建 `.env` 文件并配置环境变量：

```bash
# 复制示例配置文件
cp .env.example .env

# 编辑 .env 文件，填入你的 API 密钥
# 至少需要配置一个 AI 模型提供商（推荐 ModelScope）
```

必需的环境变量：
```env
MODELSCOPE_BASE_URL=https://api-inference.modelscope.cn/v1
MODELSCOPE_API_KEY=your_actual_api_key_here
MODEL_SCOPE_BASE_URL=https://api-inference.modelscope.cn/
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

## 环境变量配置详解

### 快速开始

1. **复制配置模板**
   ```bash
   cp .env.example .env
   ```

2. **配置 AI 模型提供商（至少选择一个）**

   **推荐：ModelScope**（免费额度，国内访问快）
   ```env
   MODELSCOPE_BASE_URL=https://api-inference.modelscope.cn/v1
   MODELSCOPE_API_KEY=sk-xxxxxxxxxx
   MODEL_SCOPE_BASE_URL=https://api-inference.modelscope.cn/
   ```
   获取 API Key：访问 [ModelScope](https://modelscope.cn) 注册并获取

   **其他支持的提供商：**
   - **智谱 AI (Zhipu)**：`ZHIPU_API_KEY=your_key`
   - **DeepSeek**：`DEEPSEEK_API_KEY=your_key`
   - **OpenAI**：`OPENAI_API_KEY=your_key`
   - **Anthropic Claude**：`ANTHROPIC_API_KEY=your_key`
   - **Google Gemini**：`GOOGLE_GENERATIVE_AI_API_KEY=your_key`

3. **配置项目路径（可选，使用默认值即可）**
   ```env
   PROJECTS_PATH=./projects
   WEBSITES_PATH=./websites
   PROJECTS_TEMPLATE_DIR=./templates
   ```

4. **配置数据库（可选）**
   ```env
   # SQLite（默认，适合开发）
   DATABASE_URL=file:./dev.db

   # 或 PostgreSQL（适合生产）
   DATABASE_URL=postgresql://user:password@localhost:5432/knowgen
   ```

### 完整配置选项

查看 `.env.example` 文件了解所有可配置选项，包括：
- 多个 AI 模型提供商
- 数据库配置（PostgreSQL / SQLite）
- 外部服务集成（Brave Search, Jina AI 等）
- 网络代理设置
- 项目路径配置

### 环境变量优先级

应用支持多种环境变量文件，按优先级排序：
1. `.env.local`（本地开发，会被 Git 忽略）
2. `.env`（通用配置，会被 Git 忽略）
3. 环境变量（系统环境变量）

⚠️ **注意**：永远不要提交包含真实 API Key 的文件到 Git！

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
