# TypeScript与Web开发完全指南
## 基于Knowgen Agent项目的实战教学

> 本文档通过Knowgen Agent项目，系统性讲解TypeScript和现代Web开发的核心技术栈，帮助你从零到一掌握完整的全栈开发能力。

---

## 📚 目录

1. [项目概览与技术栈](#1-项目概览与技术栈)
2. [TypeScript核心概念](#2-typescript核心概念)
3. [Next.js App Router架构](#3-nextjs-app-router架构)
4. [React 19核心特性](#4-react-19核心特性)
5. [前后端交互机制](#5-前后端交互机制)
6. [状态管理模式](#6-状态管理模式)
7. [AI集成与流式响应](#7-ai集成与流式响应)
8. [视频生成完整流程](#8-视频生成完整流程)
9. [最佳实践与设计模式](#9-最佳实践与设计模式)
10. [学习路径建议](#10-学习路径建议)

---

## 1. 项目概览与技术栈

### 1.1 项目简介

**Knowgen Agent** 是一个基于AI的智能课程生成系统，用户输入主题，系统自动生成包含教学内容、交互组件、视频讲解的完整课程网站。

**核心功能**：
- 🤖 AI对话生成课程大纲
- 📝 自动生成markdown教学内容
- 🎨 动态生成React交互组件
- 🎬 生成带AI配音的教学视频
- 🌐 一键发布为独立课程网站

### 1.2 完整技术栈

```
前端技术栈
├── Next.js 15 (React框架 + SSR)
├── React 19 (UI库)
├── TypeScript (类型系统)
├── Tailwind CSS v4 (原子化CSS)
├── Radix UI (无头组件库)
├── Zustand (状态管理)
├── SWR (数据获取与缓存)
└── AI SDK (流式AI响应)

后端技术栈
├── Next.js API Routes (服务端API)
├── Mastra Framework (AI Agent框架)
├── AI模型集成
│   ├── DeepSeek (推理模型)
│   ├── 智谱GLM-4.6 (对话模型)
│   ├── CogVideoX-3 (视频生成)
│   ├── Qwen2.5-VL (多模态理解)
│   └── IndexTTS-2 (语音合成)
├── FFmpeg (音视频处理)
└── Node.js (运行环境)

开发工具
├── TypeScript 5.x (类型检查)
├── ESLint (代码检查)
├── npm/pnpm (包管理)
└── Docker (容器化部署)
```

### 1.3 项目架构图

```
┌────────────────────────────────────────────────────────┐
│                    用户浏览器                           │
│  ┌──────────────────────────────────────────────────┐ │
│  │         React 19 + Next.js 15 前端应用            │ │
│  │  ├─ Chat UI (对话界面)                            │ │
│  │  ├─ Web Preview (课程预览)                        │ │
│  │  ├─ Project List (项目列表)                       │ │
│  │  └─ State Management (Zustand + SWR)             │ │
│  └──────────────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────────────┘
                 │ HTTP/WebSocket
                 ↓
┌────────────────────────────────────────────────────────┐
│              Next.js API Routes (后端)                  │
│  ┌──────────────────────────────────────────────────┐ │
│  │  /api/chat       - 流式对话API                    │ │
│  │  /api/models     - 模型列表API                    │ │
│  │  /api/projects   - 项目管理API                    │ │
│  └──────────────────────────────────────────────────┘ │
│                       ↓                                 │
│  ┌──────────────────────────────────────────────────┐ │
│  │           Mastra Agent 系统                       │ │
│  │  ├─ GenerateCourseAgent (主Agent)                │ │
│  │  ├─ ChapterVideoAgent (视频生成)                  │ │
│  │  ├─ DeepResearchAgent (深度研究)                  │ │
│  │  └─ CourseOutlineAgent (大纲生成)                │ │
│  └──────────────────────────────────────────────────┘ │
│                       ↓                                 │
│  ┌──────────────────────────────────────────────────┐ │
│  │              Tools (工具集)                        │ │
│  │  ├─ ChapterVideosTool (视频生成)                  │ │
│  │  ├─ SmartVideoEmbedTool (组件生成)                │ │
│  │  ├─ SectionInfoTool (章节管理)                    │ │
│  │  ├─ PublishProject (项目发布)                     │ │
│  │  └─ 20+ 其他工具                                  │ │
│  └──────────────────────────────────────────────────┘ │
└────────────────┬───────────────────────────────────────┘
                 │
                 ↓
┌────────────────────────────────────────────────────────┐
│                  外部服务                               │
│  ├─ 智谱AI (CogVideoX-3 视频生成)                      │
│  ├─ ModelScope (Qwen2.5-VL, IndexTTS-2)               │
│  ├─ DeepSeek API (推理模型)                            │
│  └─ FFmpeg (本地音视频处理)                            │
└────────────────────────────────────────────────────────┘
```

---

## 2. TypeScript核心概念

### 2.1 类型系统基础

TypeScript是JavaScript的超集，添加了静态类型检查。在Knowgen Agent中，类型系统确保了代码的安全性和可维护性。

#### 2.1.1 基础类型

```typescript
// 基础类型示例（来自项目）
const apiKey: string = process.env.ZHIPU_API_KEY || "";
const duration: number = 32;
const isLoading: boolean = false;
const models: string[] = ["glm-4.6", "deepseek-chat"];
```

#### 2.1.2 接口 (Interface)

接口定义对象的形状，是TypeScript的核心特性。

```typescript
// src/mastra/tools/chapter-videos.ts
interface VideoSegment {
  type: "intro" | "concept" | "demo" | "summary";  // 字面量类型
  prompt: string;
  order: number;
}

interface VideoWithAudio {
  videoPath: string;
  audioPath: string;
  type: string;
  order: number;
}

// 使用示例
const segment: VideoSegment = {
  type: "intro",
  prompt: "教学视频引入动画",
  order: 0
};
```

**学习要点**：
- `interface` 用于定义对象结构
- 字面量类型 (`"intro" | "concept"`) 限制只能是指定的值
- `?` 表示可选属性

#### 2.1.3 类型别名 (Type Alias)

```typescript
// src/store/index.ts
type ProviderItem = {
  id: string;
  name: string;
  models: Array<{ id: string; name: string }>;
};

type ProvideState = {
  provides: Array<ProviderItem>;
  defaultModel: string;
  isLoading: boolean;
  error: string | null;

  // 方法类型
  setProvides: (items: Array<ProviderItem>) => void;
  setDefaultModel: (id: string) => void;
};
```

**Interface vs Type**：
- `interface` 更适合定义对象形状，可以扩展
- `type` 更灵活，可以定义联合类型、交叉类型

### 2.2 泛型 (Generics)

泛型允许编写可重用的代码，同时保持类型安全。

```typescript
// AI SDK 中的泛型使用
import { UIMessage } from "ai";

// UIMessage 是一个泛型类型
const messages: UIMessage[] = [];

// SWR 的泛型
import useSWR from "swr";

const { data } = useSWR<{
  providers: ProviderItem[];
  defaultModel?: string;
}>("/api/models", fetcher);
```

**学习要点**：
- `<T>` 表示泛型参数
- 泛型让函数/类型能够处理多种类型
- 在使用时指定具体类型 `useSWR<DataType>`

### 2.3 函数类型

```typescript
// src/app/page.tsx
const handleSubmit = async (
  message: PromptInputMessage,
  model?: string,  // ? 表示可选参数
  options?: { webSearch?: boolean }
) => {
  // 实现
};

// 工具执行函数类型
type ToolExecuteFn = (
  { context }: { context: any },
  { abortSignal }: { abortSignal: AbortSignal }
) => Promise<any>;
```

### 2.4 高级类型

#### 2.4.1 联合类型 (Union Types)

```typescript
// src/components/ai-elements/message.tsx
type MessageRole = "user" | "assistant";

interface MessageProps {
  from: UIMessage["role"];  // 从其他类型中提取
}
```

#### 2.4.2 交叉类型 (Intersection Types)

```typescript
// src/components/ui/button.tsx
type ButtonProps = ComponentProps<"button"> & {
  variant?: "default" | "outline" | "destructive";
  size?: "sm" | "md" | "lg";
};
```

#### 2.4.3 类型断言

```typescript
// src/app/page.tsx
const formData = new FormData(e.target as HTMLFormElement);
const answer = formData.get("answer") as string;
```

### 2.5 实用工具类型

TypeScript 提供了许多内置工具类型：

```typescript
// Partial - 所有属性变为可选
type PartialConfig = Partial<Config>;

// Pick - 选择部分属性
type UserInfo = Pick<User, "name" | "email">;

// Omit - 排除部分属性
type UserWithoutPassword = Omit<User, "password">;

// Record - 创建键值对类型
type ModelMap = Record<string, Model>;

// ComponentProps - 提取组件的props类型
type ButtonPropsFromHTML = ComponentProps<"button">;
```

### 2.6 TypeScript在项目中的实战

#### 示例1：Zustand Store类型定义

```typescript
// src/store/index.ts
import { create } from 'zustand';

// 1. 定义状态类型
type ProvideState = {
  provides: Array<ProviderItem>;
  defaultModel: string;
  isLoading: boolean;
  error: string | null;

  // 2. 定义方法类型
  setProvides: (items: Array<ProviderItem>) => void;
  setDefaultModel: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (msg: string | null) => void;
};

// 3. 创建store时传入类型
export const useProviderStore = create<ProvideState>((set) => ({
  provides: [],
  defaultModel: "",
  isLoading: false,
  error: null,

  setProvides: (items) => set({ provides: items }),
  setDefaultModel: (id) => set({ defaultModel: id }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (msg) => set({ error: msg }),
}));
```

**类型安全的好处**：
```typescript
// ✅ TypeScript会提示可用的方法
const { defaultModel, setDefaultModel } = useProviderStore();

// ✅ 参数类型检查
setDefaultModel("glm-4.6");  // 正确

// ❌ 类型错误会被捕获
setDefaultModel(123);  // 错误：参数应为string
```

#### 示例2：React组件类型

```typescript
// src/components/ai-elements/message.tsx
import type { ComponentProps, HTMLAttributes } from "react";
import type { UIMessage } from "ai";

// 方式1：扩展HTML元素属性
export type MessageProps = HTMLAttributes<HTMLDivElement> & {
  from: UIMessage["role"];
};

// 方式2：使用ComponentProps
export type MessageContentProps = ComponentProps<"div"> & {
  variant?: "contained" | "flat";
};

export const Message = ({ className, from, ...props }: MessageProps) => (
  <div className={cn("group flex w-full", className)} {...props} />
);
```

---

## 3. Next.js App Router架构

### 3.1 App Router vs Pages Router

Next.js 13+引入了全新的App Router，基于React Server Components。

**关键区别**：

| 特性 | Pages Router (旧) | App Router (新) |
|------|------------------|----------------|
| 路由文件 | `pages/index.tsx` | `app/page.tsx` |
| 布局 | `_app.tsx` | `layout.tsx` |
| API路由 | `pages/api/` | `app/api/route.ts` |
| 数据获取 | `getServerSideProps` | Server Components |
| 默认行为 | Client Component | Server Component |

### 3.2 文件结构约定

```
app/
├── layout.tsx          # 根布局（所有页面共享）
├── page.tsx            # 首页路由
├── api/
│   ├── chat/
│   │   └── route.ts    # POST /api/chat
│   ├── models/
│   │   └── route.ts    # GET /api/models
│   └── projects/
│       └── route.ts    # GET /api/projects
└── globals.css         # 全局样式
```

### 3.3 Server Components vs Client Components

#### Server Components (默认)

```typescript
// app/api/chat/route.ts
import { getMastra } from "@/mastra";

// 这是一个Server Component，在服务端运行
export async function POST(request: Request) {
  const mastra = getMastra();
  const agent = mastra.getAgent("GenerateCourseAgent");

  // 可以直接访问数据库、文件系统等
  const stream = await agent.generate(messages);

  return new Response(stream);
}
```

**特点**：
- ✅ 可以直接访问后端资源
- ✅ 减少客户端JavaScript大小
- ❌ 不能使用浏览器API
- ❌ 不能使用React Hooks

#### Client Components

```typescript
// src/app/page.tsx
"use client";  // 声明为客户端组件

import { useState } from "react";
import { useChat } from "@ai-sdk/react";

export default function Home() {
  const [input, setInput] = useState("");
  const { messages, sendMessage } = useChat({
    api: "/api/chat"
  });

  // 可以使用所有React特性
  return <div>...</div>;
}
```

**特点**：
- ✅ 可以使用React Hooks
- ✅ 可以使用浏览器API
- ✅ 可以处理交互事件
- ❌ 增加客户端包大小

### 3.4 API Routes详解

#### 示例：聊天API

```typescript
// app/api/chat/route.ts
import { getMastra } from "@/mastra";

export async function POST(request: Request) {
  // 1. 解析请求
  const { message, model } = await request.json();
  const headers = request.headers;
  const provider = headers.get("PROVIDER");
  const apiKey = headers.get("API_KEY");

  // 2. 获取Agent
  const mastra = getMastra();
  const agent = mastra.getAgent("GenerateCourseAgent");

  // 3. 配置运行时上下文
  const runtimeContext = new Map();
  runtimeContext.set("model", getModel(provider, model, apiKey));

  // 4. 流式生成
  const stream = await agent.generate({
    model: getModel(provider, model, apiKey),
    messages: message,
    abortSignal: request.signal,
  });

  // 5. 返回流式响应
  return stream.toDataStreamResponse();
}
```

**学习要点**：
- `POST`, `GET`, `PUT`, `DELETE` 函数名对应HTTP方法
- `request: Request` 是Web标准的Request对象
- 返回 `Response` 对象
- 支持流式响应

### 3.5 数据获取模式

#### 3.5.1 客户端数据获取 (SWR)

```typescript
// src/hooks/use-providers.ts
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then(r => r.json());

export const useProviders = () => {
  const { data, error, isLoading } = useSWR<ProvidersData>(
    "/api/models",
    fetcher,
    {
      dedupingInterval: 60_000 * 5,  // 5分钟内不重复请求
      revalidateOnFocus: false,       // 切换窗口不重新验证
    }
  );

  return { data, error, isLoading };
};
```

**SWR特性**：
- 自动缓存
- 自动重新验证
- 焦点重新验证
- 间隔轮询

#### 3.5.2 服务端数据获取

```typescript
// Server Component 直接async/await
export default async function ProjectPage({ params }) {
  const project = await fetchProject(params.id);

  return <div>{project.title}</div>;
}
```

---

## 4. React 19核心特性

### 4.1 Hooks深度解析

#### 4.1.1 useState - 状态管理

```typescript
// src/app/page.tsx
const [input, setInput] = useState<string>("");
const [showWebPreview, setShowWebPreview] = useState<boolean>(false);

// 使用函数式更新
setInput(prev => prev + "新内容");
```

#### 4.1.2 useEffect - 副作用

```typescript
// src/components/chat-ui/chat-model-select.tsx
useEffect(() => {
  if (defaultModel) {
    onChange?.(defaultModel);
  }
}, [defaultModel]);  // 依赖数组
```

**useEffect规则**：
- 第一个参数：副作用函数
- 第二个参数：依赖数组
  - `[]` 只在mount时执行一次
  - `[dep]` 依赖变化时执行
  - 不传 每次渲染都执行

#### 4.1.3 useRef - 引用

```typescript
// src/app/page.tsx
const chatInputRef = useRef<ChatInputRef>(null);

// 调用子组件方法
chatInputRef.current?.attachmentsClear();
chatInputRef.current?.setModel("glm-4.6");
```

#### 4.1.4 useCallback - 记忆化回调

```typescript
// src/components/ai-elements/conversation.tsx
const handleScrollToBottom = useCallback(() => {
  scrollToBottom();
}, [scrollToBottom]);
```

#### 4.1.5 useMemo - 记忆化值

```typescript
const Component = ({ part }: { part: ToolUIPart }) => {
  const toolName = useMemo(
    () => part.type.split("-")[1].toLowerCase(),
    [part.type]
  );

  return <div>{toolName}</div>;
};
```

### 4.2 组件模式

#### 4.2.1 受控组件 vs 非受控组件

```typescript
// 受控组件 - 值由React状态控制
const [value, setValue] = useState("");
<input value={value} onChange={e => setValue(e.target.value)} />

// 非受控组件 - 值由DOM管理
const inputRef = useRef<HTMLInputElement>(null);
<input ref={inputRef} defaultValue="初始值" />
```

#### 4.2.2 复合组件模式

```typescript
// src/components/ai-elements/conversation.tsx

// 父组件
export const Conversation = ({ children }: Props) => (
  <StickToBottom className="relative flex-1 overflow-y-auto">
    {children}
  </StickToBottom>
);

// 子组件
export const ConversationContent = ({ children }: Props) => (
  <StickToBottom.Content className="p-4">
    {children}
  </StickToBottom.Content>
);

// 使用
<Conversation>
  <ConversationContent>
    {messages.map(msg => <Message key={msg.id} {...msg} />)}
  </ConversationContent>
</Conversation>
```

#### 4.2.3 Render Props模式

```typescript
// WebPreview使用Context + Provider
const WebPreviewContext = createContext<WebPreviewContextValue | null>(null);

export const WebPreview = ({ children }) => {
  const [url, setUrl] = useState("");

  return (
    <WebPreviewContext.Provider value={{ url, setUrl }}>
      {children}
    </WebPreviewContext.Provider>
  );
};

// 子组件访问context
const WebPreviewUrl = () => {
  const { url, setUrl } = useContext(WebPreviewContext);
  return <input value={url} onChange={e => setUrl(e.target.value)} />;
};
```

### 4.3 性能优化

#### 4.3.1 React.memo

```typescript
const ExpensiveComponent = React.memo(({ data }) => {
  // 只有data变化时才重新渲染
  return <div>{data}</div>;
});
```

#### 4.3.2 懒加载

```typescript
const HeavyComponent = lazy(() => import('./HeavyComponent'));

<Suspense fallback={<Spinner />}>
  <HeavyComponent />
</Suspense>
```

---

## 5. 前后端交互机制

### 5.1 HTTP请求流程

```
用户点击发送
    ↓
handleSubmit()
    ↓
sendMessage({ text, files }, { body: { model, webSearch } })
    ↓
AI SDK DefaultChatTransport
    ↓
POST /api/chat
    ├─ Headers: { PROVIDER, API_KEY }
    └─ Body: { id, message, model, webSearch }
    ↓
Next.js API Route Handler
    ↓
Mastra Agent.generate()
    ↓
流式响应 (Server-Sent Events)
    ↓
useChat Hook接收
    ↓
messages状态更新
    ↓
UI重新渲染
```

### 5.2 流式响应 (Streaming)

#### 5.2.1 服务端实现

```typescript
// app/api/chat/route.ts
export async function POST(request: Request) {
  const agent = mastra.getAgent("GenerateCourseAgent");

  // agent.generate返回流式响应
  const stream = await agent.generate({
    messages,
    model,
    onStepFinish: ({ response }) => {
      // 每个步骤完成时触发
      console.log("Step finished:", response);
    }
  });

  // 转换为Data Stream Response (SSE格式)
  return stream.toDataStreamResponse();
}
```

#### 5.2.2 客户端接收

```typescript
// src/app/page.tsx
const { messages, sendMessage, status } = useChat({
  transport: new DefaultChatTransport({
    api: "/api/chat",
  }),

  onData: (dataPart) => {
    // 接收自定义数据事件
    if (dataPart.type === "data-publish-success") {
      setShowWebPreview(true);
      setWebPreviewUrl(dataPart.data.url);
    }
  },

  onError: (error) => {
    toast.error(error.message);
  }
});
```

### 5.3 消息格式

#### UIMessage结构

```typescript
interface UIMessage {
  id: string;
  role: "user" | "assistant";
  parts: UIMessagePart[];
}

type UIMessagePart =
  | { type: "text", text: string }
  | { type: "file", url: string, mediaType: string }
  | { type: "reasoning", text: string }
  | { type: "source-url", url: string }
  | {
      type: `tool-${string}`,
      toolCallId: string,
      toolName: string,
      input: any,
      output: any,
      state: "input-available" | "output-available" | "output-error"
    };
```

#### 消息流转

```typescript
// 1. 用户发送文本消息
sendMessage({ text: "创建课程" });

// 2. messages更新，添加user消息
messages = [
  {
    id: "msg-1",
    role: "user",
    parts: [{ type: "text", text: "创建课程" }]
  }
];

// 3. 流式接收assistant响应
messages = [
  ...,
  {
    id: "msg-2",
    role: "assistant",
    parts: [
      { type: "reasoning", text: "分析用户需求..." },
      { type: "tool-call", toolName: "CourseOutlineTool", state: "input-available" },
      { type: "text", text: "正在生成课程大纲..." }
    ]
  }
];

// 4. 工具执行完成，更新part
messages[1].parts[1].state = "output-available";
messages[1].parts[1].output = { outline: [...] };
```

### 5.4 文件上传流程

```typescript
// src/app/page.tsx
const handleSubmit = async (message, model) => {
  // 1. 转换文件为base64
  function blobToBase64(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }

  // 2. 处理所有文件
  for (const file of message.files || []) {
    const response = await fetch(file.url);
    const blob = await response.blob();
    file.url = await blobToBase64(blob) as string;
  }

  // 3. 发送
  sendMessage({
    text: message.text,
    files: message.files  // 现在是base64编码
  });
};
```

---

## 6. 状态管理模式

### 6.1 Zustand - 全局状态

#### 6.1.1 创建Store

```typescript
// src/store/index.ts
import { create } from 'zustand';

type ProvideState = {
  // 状态
  provides: Array<ProviderItem>;
  defaultModel: string;
  isLoading: boolean;
  error: string | null;

  // Actions
  setProvides: (items: Array<ProviderItem>) => void;
  setDefaultModel: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (msg: string | null) => void;
};

export const useProviderStore = create<ProvideState>((set) => ({
  // 初始状态
  provides: [],
  defaultModel: "",
  isLoading: false,
  error: null,

  // Actions实现
  setProvides: (items) => set({ provides: items }),
  setDefaultModel: (id) => set({ defaultModel: id }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (msg) => set({ error: msg }),
}));
```

#### 6.1.2 使用Store

```typescript
// 方式1：使用全部状态
const { defaultModel, setDefaultModel, isLoading } = useProviderStore();

// 方式2：选择性订阅（性能优化）
const defaultModel = useProviderStore(state => state.defaultModel);

// 方式3：在非组件中使用
useProviderStore.getState().setDefaultModel("glm-4.6");
useProviderStore.setState({ isLoading: true });
```

### 6.2 AI SDK - 对话状态

```typescript
const {
  messages,        // 消息数组
  setMessages,     // 设置消息
  sendMessage,     // 发送消息
  status,          // "ready" | "streaming" | "error"
  error,           // Error对象
  stop,            // 中止流式响应
  clearError,      // 清除错误
  reload,          // 重新加载最后一条消息
} = useChat({
  api: "/api/chat",

  // 流式数据处理
  onData: (dataPart) => {
    console.log("Received:", dataPart);
  },

  // 完成回调
  onFinish: (message) => {
    console.log("Finished:", message);
  },

  // 错误处理
  onError: (error) => {
    toast.error(error.message);
  }
});
```

### 6.3 SWR - 数据缓存

```typescript
// src/hooks/use-providers.ts
export const useProviders = () => {
  const { data, error, isLoading, mutate } = useSWR<ProvidersData>(
    "/api/models",  // 缓存key
    fetcher,        // 获取函数
    {
      dedupingInterval: 60_000 * 5,  // 去重时间
      revalidateOnFocus: false,       // 焦点时不重新验证
      revalidateOnReconnect: true,    // 重连时重新验证

      // 成功回调
      onSuccess: (data) => {
        if (data?.providers?.length > 0) {
          const model = data.providers[0].models[0].id;
          useProviderStore.setState({ defaultModel: model });
        }
      }
    }
  );

  return { data, error, isLoading, mutate };
};
```

**SWR特性**：
- ✅ 自动缓存和去重
- ✅ 焦点重新验证
- ✅ 网络恢复时重新验证
- ✅ 轮询支持
- ✅ 乐观更新

### 6.4 useState - 本地状态

```typescript
// src/app/page.tsx
const [input, setInput] = useState("");
const [showWebPreview, setShowWebPreview] = useState(false);
const [webPreviewUrl, setWebPreviewUrl] = useState<string>("");

// 函数式更新
setWebPreviewUrl(prev => {
  const [base, hash = ""] = prev.split("#");
  const sep = base.includes("?") ? "&" : "?";
  const stamp = `reload_ts=${Date.now()}`;
  return `${base}${sep}${stamp}${hash ? `#${hash}` : ""}`;
});
```

### 6.5 状态管理最佳实践

```typescript
// ✅ 好的实践

// 1. 根据作用域选择状态管理
const globalTheme = useThemeStore();      // 全局 -> Zustand
const chatMessages = useChat();           // 对话 -> AI SDK
const providers = useProviders();         // 缓存数据 -> SWR
const [localInput, setLocalInput] = useState("");  // 本地 -> useState

// 2. 避免状态冗余
// ❌ 不要同时在Zustand和useState中存储相同数据
const [model1, setModel1] = useState("");
const model2 = useProviderStore(s => s.defaultModel);

// ✅ 单一数据源
const model = useProviderStore(s => s.defaultModel);

// 3. 派生状态使用useMemo
const filteredMessages = useMemo(
  () => messages.filter(m => m.role === "user"),
  [messages]
);
```

---

## 7. AI集成与流式响应

### 7.1 Mastra框架架构

```typescript
// src/mastra/index.ts
import { Mastra } from "@mastra/core";

const mastra = new Mastra({
  // 注册Agents
  agents: {
    GenerateCourseAgent,
    ChapterVideoAgent,
    DeepResearchAgent,
  },

  // 注册Workflows
  workflows: { testWorkflow },

  // 存储配置
  storage: getStorage(),

  // 遥测配置
  telemetry: { enabled: false },
});
```

### 7.2 Agent定义

```typescript
// src/mastra/agents/chapter-video-agent.ts
import { Agent } from "@mastra/core/agent";

export const ChapterVideoAgent = new Agent({
  name: "ChapterVideoAgent",

  // 系统提示词
  instructions: `你是一个专业的教学视频制作专家...`,

  // 使用的模型
  model: deepseek("deepseek-chat"),

  // 可用工具
  tools: {
    ChapterVideosTool,
    SmartVideoEmbedTool
  },
});
```

### 7.3 Tool定义

```typescript
// src/mastra/tools/chapter-videos.ts
import { createTool } from "@mastra/core";
import z from "zod";

export const ChapterVideosTool = createTool({
  id: "ChapterVideos",

  description: "使用CogVideoX-3生成教学视频",

  // 输入Schema（Zod验证）
  inputSchema: z.object({
    sectionTitle: z.string().describe("章节标题"),
    sectionDescription: z.string().describe("章节描述"),
    sectionGoal: z.string().describe("教学目标"),
    mode: z.enum(["course", "quiz"]).describe("章节模式"),
    keyPoints: z.array(z.string()).optional().describe("章节要点")
  }),

  // 输出Schema
  outputSchema: z.object({
    videoUrl: z.string().describe("视频URL"),
    thumbnail: z.string().describe("缩略图"),
    duration: z.number().describe("时长(秒)")
  }),

  // 执行函数
  execute: async ({ context }, { abortSignal }) => {
    const { sectionTitle, sectionDescription, ...rest } = context;

    // 1. 生成视频片段
    const videos = await generateVideoSegments();

    // 2. 添加配音
    const videosWithAudio = await addVoiceovers(videos);

    // 3. 拼接视频
    const finalVideo = await concatVideos(videosWithAudio);

    return finalVideo;
  },
});
```

### 7.4 流式响应实现

#### 7.4.1 服务端

```typescript
// app/api/chat/route.ts
export async function POST(request: Request) {
  const agent = mastra.getAgent("GenerateCourseAgent");

  // Agent生成返回流
  const stream = await agent.generate({
    messages,
    model,

    // 步骤完成回调
    onStepFinish: ({ response, text, toolCalls }) => {
      console.log("Step:", { response, text, toolCalls });
    },

    // 中止信号
    abortSignal: request.signal,
  });

  // 转换为SSE格式
  return stream.toDataStreamResponse();
}
```

**Server-Sent Events (SSE) 格式**：
```
data: {"type":"text","text":"正在分析..."}

data: {"type":"tool-call","toolName":"DeepResearchTool","state":"input-available"}

data: {"type":"tool-output","toolCallId":"call-1","output":{"result":"..."}}

data: {"type":"data-publish-success","data":{"url":"/projects/123"}}

data: [DONE]
```

#### 7.4.2 客户端

```typescript
// src/app/page.tsx
const { messages, sendMessage, status } = useChat({
  transport: new DefaultChatTransport({
    api: "/api/chat",

    // 准备请求
    prepareSendMessagesRequest: (data) => ({
      body: {
        id: data.id,
        message: data.messages,
        ...data.body,
      },
    }),
  }),

  // 接收流式数据
  onData: (dataPart) => {
    if (dataPart.type === "data-publish-success") {
      // 处理自定义事件
      setShowWebPreview(true);
      setWebPreviewUrl(dataPart.data.url);
    }
  },

  // 完成回调
  onFinish: (message) => {
    console.log("完成:", message);
  },

  // 错误处理
  onError: (error) => {
    toast.error(error.message);
  },
});
```

### 7.5 多Agent协作

```typescript
// src/mastra/tools/section-info.ts

// 在SectionInfoTool中调用ChapterVideoAgent
const mastra = getMastra();
const chapterVideoAgent = mastra.getAgent("ChapterVideoAgent");

// 构建prompt
const prompt = `请为以下章节生成教学视频：
章节标题：${title}
章节描述：${description}
教学目标：${goal}`;

// 调用Agent
const response = await chapterVideoAgent.generate(prompt);

// 解析响应
const { videoResult, videoSectionCode } = JSON.parse(response.text);
```

**Agent编排模式**：
```
GenerateCourseAgent (主Agent)
    ↓ 调用Tool
SectionInfoTool
    ↓ 需要视频时
ChapterVideoAgent (子Agent)
    ↓ 调用Tools
    ├─ ChapterVideosTool (生成视频)
    └─ SmartVideoEmbedTool (生成组件)
    ↓ 返回结果
回到SectionInfoTool
    ↓ 保存组件
继续GenerateCourseAgent流程
```

---

## 8. 视频生成完整流程

### 8.1 技术架构

```
章节生成请求
    ↓
SectionInfoTool (检测需要视频)
    ↓
ChapterVideoAgent
    ↓
ChapterVideosTool
    ├─ 1. 分解为4个片段 (intro/concept/demo/summary)
    ├─ 2. 并行生成视频 (智谱CogVideoX-3)
    ├─ 3. 为每个视频生成配音脚本 (Qwen2.5-VL)
    ├─ 4. 合成配音音频 (IndexTTS-2)
    ├─ 5. 合成音视频 (FFmpeg)
    └─ 6. 拼接最终视频 (FFmpeg)
    ↓
SmartVideoEmbedTool (生成React组件)
    ↓
保存组件 + 添加到references
```

### 8.2 核心代码解析

#### 8.2.1 视频片段生成

```typescript
// src/mastra/tools/chapter-videos.ts

// 1. 生成单个视频片段
async function generateVideoSegment(segment: VideoSegment) {
  // 调用智谱API
  const response = await fetch(
    "https://open.bigmodel.cn/api/paas/v4/videos/generations",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ZHIPU_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "cogvideox-3",
        prompt: segment.prompt,
        quality: "quality",      // 质量优先
        size: "1920x1080",      // 1080P
        fps: 30,                // 30帧/秒
        with_audio: false       // 不包含音频（后续添加）
      }),
    }
  );

  const result = await response.json();

  // 异步任务，需要轮询结果
  if (result.task_id) {
    return await handleAsyncVideoTask(result.task_id);
  }

  return {
    url: result.video_url,
    thumbnail: result.cover_image_url,
    order: segment.order
  };
}

// 2. 轮询任务结果
async function handleAsyncVideoTask(taskId: string) {
  while (true) {
    const result = await fetch(
      `https://open.bigmodel.cn/api/paas/v4/async-result/${taskId}`,
      { headers: zhipuHeaders }
    );

    const data = await result.json();

    if (data.task_status === "SUCCESS") {
      return {
        url: data.video_url,
        thumbnail: data.cover_image_url
      };
    } else if (data.task_status === "FAILED") {
      throw new Error(`视频生成失败: ${data.error_msg}`);
    }

    // 等待10秒后再次查询
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
}
```

#### 8.2.2 AI配音生成

```typescript
// src/mastra/tools/index-tts.ts

// 1. 分析视频生成配音脚本
async function generateVoiceoverScript(params: {
  videoUrl: string;
  type: "intro" | "concept" | "demo" | "summary";
  sectionTitle: string;
  sectionDescription: string;
}) {
  const systemPrompt = `你是专业的教育视频配音脚本撰写专家。
要求：
1. 配音时长8-12秒（约25-40字）
2. 语言简洁明了
3. 突出教学重点
4. 只输出配音文本`;

  // 调用ModelScope Qwen2.5-VL (多模态模型)
  const response = await fetch(
    `${MODELSCOPE_BASE_URL}/chat/completions`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${MODELSCOPE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "Qwen/Qwen2.5-VL-7B-Instruct",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "video", video_url: params.videoUrl },
              { type: "text", text: `生成${params.type}配音脚本` }
            ]
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    }
  );

  const result = await response.json();
  return result.choices[0].message.content;
}

// 2. 合成语音
async function generateSpeech(text: string) {
  // 第一步：创建TTS任务
  const formData = new FormData();
  formData.append("data", JSON.stringify([
    "与音色参考音频相同",  // 情感控制方法
    null,                  // 音色参考（无）
    text,                  // 要合成的文本
    null,                  // 情感参考
    0.8,                   // 情感权重
    // ... 其他参数
  ]));

  const callResponse = await fetch(
    `${INDEXTTS_BASE_URL}/call/gen_single`,
    {
      method: "POST",
      body: formData,
    }
  );

  const callResult = await callResponse.json();
  const eventId = callResult.event_id;

  // 第二步：轮询任务结果
  let attempts = 0;
  while (attempts < 60) {
    await new Promise(resolve => setTimeout(resolve, 5000));

    const statusResponse = await fetch(
      `${INDEXTTS_BASE_URL}/call/gen_single/${eventId}`
    );
    const statusData = await statusResponse.json();

    if (statusData.status === "complete") {
      const audioUrl = statusData.data[0].url;

      // 下载音频到本地
      const audioBuffer = await fetch(audioUrl).then(r => r.arrayBuffer());
      const audioPath = path.join(tempDir, `tts_${Date.now()}.wav`);
      await fs.promises.writeFile(audioPath, Buffer.from(audioBuffer));

      return { audioPath, audioUrl };
    }

    attempts++;
  }

  throw new Error("TTS生成超时");
}
```

#### 8.2.3 音视频合成

```typescript
// src/mastra/tools/chapter-videos.ts

async function addVoiceoverToVideo(params) {
  const { videoUrl, segment, tempDir, order } = params;

  // 1. 生成配音脚本
  const script = await generateVoiceoverScript({ videoUrl, ... });

  // 2. 下载视频
  const videoPath = path.join(tempDir, `video_${order}.mp4`);
  const videoBuffer = await fetch(videoUrl).then(r => r.arrayBuffer());
  await fs.promises.writeFile(videoPath, Buffer.from(videoBuffer));

  // 3. 生成配音
  const { audioPath } = await generateSpeech(script);

  // 4. 使用FFmpeg合成
  const outputPath = path.join(tempDir, `video_with_audio_${order}.mp4`);
  const ffmpegCommand = `ffmpeg \
    -i "${videoPath}" \
    -i "${audioPath}" \
    -c:v copy \
    -c:a aac \
    -b:a 128k \
    -map 0:v:0 \
    -map 1:a:0 \
    -shortest \
    "${outputPath}"`;

  await Bash.execute({ context: { command: ffmpegCommand } });

  return { videoPath: outputPath, audioPath, order };
}
```

#### 8.2.4 视频拼接

```typescript
async function concatVideosWithAudio(videosWithAudio, tempDir, thumbnail) {
  // 1. 创建concat列表文件
  const concatListPath = path.join(tempDir, "concat_list.txt");
  const concatListContent = videosWithAudio
    .sort((a, b) => a.order - b.order)
    .map(video => `file '${video.videoPath}'`)
    .join('\n');
  await fs.promises.writeFile(concatListPath, concatListContent);

  // 2. 使用FFmpeg拼接
  const outputPath = path.join(tempDir, `chapter_video_${Date.now()}.mp4`);
  const ffmpegCommand = `ffmpeg \
    -f concat \
    -safe 0 \
    -i "${concatListPath}" \
    -c:v libx264 \
    -preset medium \
    -crf 18 \
    -c:a aac \
    -b:a 128k \
    -movflags +faststart \
    "${outputPath}"`;

  await Bash.execute({ context: { command: ffmpegCommand } });

  // 3. 移动到public目录
  const publicDir = path.join(process.cwd(), "public", "videos");
  await fs.promises.mkdir(publicDir, { recursive: true });

  const finalPath = path.join(publicDir, path.basename(outputPath));
  await fs.promises.copyFile(outputPath, finalPath);

  return {
    url: `/videos/${path.basename(outputPath)}`,
    thumbnail,
    duration: videosWithAudio.length * 8  // 估算
  };
}
```

### 8.3 React组件生成

```typescript
// src/mastra/tools/smart-video-embed.ts

function generateSimpleVideoSectionCode(params: {
  videoUrl: string;
  thumbnail: string;
  duration: number;
  sectionIndex: number;
}): string {
  const { videoUrl, thumbnail, duration, sectionIndex } = params;

  return `import { useRef, useState } from 'react';
import { Card } from "../ui/card";
import section_doc from "./section-${sectionIndex}.md?raw";

export default function Section${sectionIndex}WithVideo(props) {
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef(null);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-center">教学视频</h3>
          <p className="text-sm text-gray-600 text-center">
            ${duration}秒教学内容 · 含专业配音讲解
          </p>
        </div>

        <video
          ref={videoRef}
          src="${videoUrl}"
          controls
          className="w-full max-w-3xl mx-auto rounded-lg shadow-lg bg-black"
          poster="${thumbnail}"
          preload="metadata"
          onLoadStart={() => setIsLoading(true)}
          onCanPlay={() => setIsLoading(false)}
          style={{ minHeight: '400px' }}
        >
          您的浏览器不支持视频播放
        </video>

        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="font-medium mb-1">学习提示</p>
          <p>建议开启声音观看。视频包含引入、概念、演示、总结四个部分。</p>
        </div>
      </Card>

      <div className="prose prose-sm max-w-none">
        <div dangerouslySetInnerHTML={{ __html: section_doc }} />
      </div>
    </div>
  );
}`;
}
```

### 8.4 完整工作流

```typescript
// src/mastra/tools/section-info.ts (整合点)

// 检查是否需要生成视频
if (mode === "course" && shouldGenerateChapterVideo(nextSection)) {
  try {
    // 1. 获取Agent
    const mastra = getMastra();
    const chapterVideoAgent = mastra.getAgent("ChapterVideoAgent");

    // 2. 提取关键知识点
    const keyPoints = extractKeyPoints(description);

    // 3. 构建prompt
    const prompt = `请为以下章节生成教学视频：
章节标题：${title}
章节描述：${description}
教学目标：${goal}
关键知识点：${keyPoints.join(', ')}

请使用ChapterVideosTool生成4个视频片段并拼接，
然后使用SmartVideoEmbedTool生成视频组件代码。`;

    // 4. 调用Agent
    const response = await chapterVideoAgent.generate(prompt);

    // 5. 解析JSON响应
    const { videoResult, videoSectionCode } = JSON.parse(response.text);

    // 6. 保存视频组件
    const componentPath = path.join(
      web_path,
      `src/components/sections/section-${current_section_index}-video.tsx`
    );
    await fs.promises.writeFile(componentPath, videoSectionCode);

    // 7. 添加到章节references
    nextSection.references = [
      ...(references || []),
      videoResult.videoUrl
    ];

    console.log(`✅ 视频生成完成: ${videoResult.videoUrl}`);

  } catch (error) {
    console.error(`❌ 视频生成失败:`, error.message);
    // 继续执行，不中断章节生成
  }
}
```

---

## 9. 最佳实践与设计模式

### 9.1 代码组织

#### 9.1.1 目录结构

```
src/
├── app/                    # Next.js页面和API
│   ├── api/               # API路由
│   ├── globals.css        # 全局样式
│   ├── layout.tsx         # 根布局
│   └── page.tsx           # 首页
├── components/            # React组件
│   ├── ai-elements/       # AI相关通用组件
│   ├── chat-ui/           # 聊天UI组件
│   ├── projects/          # 项目相关组件
│   └── ui/                # 基础UI组件
├── hooks/                 # 自定义Hooks
├── lib/                   # 工具函数
├── mastra/                # Mastra配置
│   ├── agents/            # Agent定义
│   ├── prompts/           # 提示词
│   ├── tools/             # 工具定义
│   └── index.ts           # Mastra实例
├── store/                 # 状态管理
└── types/                 # TypeScript类型定义
```

#### 9.1.2 文件命名

```
kebab-case (推荐)
├── use-providers.ts
├── chat-input.tsx
└── section-info.ts

PascalCase (组件)
├── ChatInput.tsx
├── Message.tsx
└── WebPreview.tsx

camelCase (函数/变量)
├── generateVideo
├── handleSubmit
└── isLoading
```

### 9.2 TypeScript最佳实践

#### 9.2.1 类型定义

```typescript
// ✅ 好的做法

// 1. 使用interface定义对象类型
interface User {
  id: string;
  name: string;
  email: string;
}

// 2. 使用type定义联合类型
type Status = "idle" | "loading" | "success" | "error";

// 3. 使用泛型提高复用性
function fetchData<T>(url: string): Promise<T> {
  return fetch(url).then(r => r.json());
}

// 4. 使用as const创建常量类型
const MODES = ["course", "quiz", "test"] as const;
type Mode = typeof MODES[number];  // "course" | "quiz" | "test"

// 5. 避免any，使用unknown
function process(data: unknown) {
  if (typeof data === "string") {
    // TypeScript知道这里data是string
    return data.toUpperCase();
  }
}
```

#### 9.2.2 类型保护

```typescript
// 类型谓词
function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "name" in value
  );
}

// 使用
if (isUser(data)) {
  console.log(data.name);  // TypeScript知道data是User
}
```

### 9.3 React组件模式

#### 9.3.1 组合vs继承

```typescript
// ✅ 好：使用组合
<Card>
  <CardHeader>
    <CardTitle>标题</CardTitle>
  </CardHeader>
  <CardContent>
    内容
  </CardContent>
</Card>

// ❌ 避免：类继承
class MyCard extends Card {
  // ...
}
```

#### 9.3.2 Props传递

```typescript
// ✅ 好：使用展开运算符
type ButtonProps = ComponentProps<"button"> & {
  variant?: "default" | "outline";
};

const Button = ({ variant, className, ...props }: ButtonProps) => (
  <button
    className={cn(baseStyles, variantStyles[variant], className)}
    {...props}  // 传递所有原生props
  />
);

// ❌ 避免：手动列出所有props
const Button = ({ variant, className, onClick, disabled, ... }) => (
  <button onClick={onClick} disabled={disabled} ... />
);
```

#### 9.3.3 条件渲染

```typescript
// ✅ 好：使用短路运算符
{isLoading && <Spinner />}
{error && <Alert>{error.message}</Alert>}

// ✅ 好：三元运算符
{status === "loading" ? <Spinner /> : <Content />}

// ❌ 避免：复杂的嵌套
{isLoading ? (
  <Spinner />
) : error ? (
  <Alert />
) : data ? (
  <Content />
) : null}

// ✅ 好：提取为变量
const renderContent = () => {
  if (isLoading) return <Spinner />;
  if (error) return <Alert />;
  if (data) return <Content />;
  return null;
};

return <div>{renderContent()}</div>;
```

### 9.4 性能优化

#### 9.4.1 避免不必要的重渲染

```typescript
// ✅ 使用React.memo
const ExpensiveComponent = React.memo(({ data }) => {
  return <div>{/* 复杂渲染 */}</div>;
});

// ✅ 使用useCallback
const handleClick = useCallback(() => {
  // 处理点击
}, [依赖]);

// ✅ 使用useMemo
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);
```

#### 9.4.2 代码分割

```typescript
// ✅ 动态导入
const HeavyComponent = lazy(() => import('./HeavyComponent'));

<Suspense fallback={<Spinner />}>
  <HeavyComponent />
</Suspense>
```

#### 9.4.3 列表渲染

```typescript
// ✅ 好：使用稳定的key
{messages.map(msg => (
  <Message key={msg.id} {...msg} />
))}

// ❌ 避免：使用index作为key
{messages.map((msg, i) => (
  <Message key={i} {...msg} />
))}
```

### 9.5 错误处理

#### 9.5.1 Try-Catch

```typescript
// ✅ 好：捕获具体错误
try {
  const result = await generateVideo();
  return result;
} catch (error) {
  if (error instanceof VideoGenerationError) {
    console.error("视频生成失败:", error.message);
    // 降级处理
  } else {
    console.error("未知错误:", error);
    throw error;  // 重新抛出未知错误
  }
}
```

#### 9.5.2 错误边界

```typescript
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }

    return this.props.children;
  }
}

// 使用
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

### 9.6 异步处理

```typescript
// ✅ 好：使用async/await
async function fetchData() {
  try {
    const response = await fetch("/api/data");
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(error);
  }
}

// ✅ 好：并行请求
const [user, posts, comments] = await Promise.all([
  fetchUser(),
  fetchPosts(),
  fetchComments()
]);

// ❌ 避免：串行请求
const user = await fetchUser();
const posts = await fetchPosts();
const comments = await fetchComments();
```

---

## 10. 学习路径建议

### 10.1 初级阶段（1-2个月）

#### Week 1-2: JavaScript/TypeScript基础

**学习目标**：
- ✅ 掌握ES6+语法
- ✅ 理解TypeScript类型系统
- ✅ 熟悉异步编程

**实践任务**：
```typescript
// 任务1：实现一个类型安全的工具函数
function groupBy<T, K extends keyof T>(
  array: T[],
  key: K
): Record<string, T[]> {
  return array.reduce((result, item) => {
    const group = String(item[key]);
    if (!result[group]) result[group] = [];
    result[group].push(item);
    return result;
  }, {} as Record<string, T[]>);
}

// 任务2：实现Promise链
async function processData() {
  const data = await fetchData();
  const processed = await processData(data);
  const saved = await saveData(processed);
  return saved;
}
```

#### Week 3-4: React基础

**学习目标**：
- ✅ 掌握组件、Props、State
- ✅ 理解Hooks
- ✅ 熟悉组件生命周期

**实践任务**：
```typescript
// 任务：实现一个待办事项组件
interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState("");

  const addTodo = () => {
    setTodos([...todos, {
      id: Date.now().toString(),
      text: input,
      completed: false
    }]);
    setInput("");
  };

  const toggleTodo = (id: string) => {
    setTodos(todos.map(todo =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  return (
    <div>
      <input value={input} onChange={e => setInput(e.target.value)} />
      <button onClick={addTodo}>添加</button>
      {todos.map(todo => (
        <div key={todo.id}>
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => toggleTodo(todo.id)}
          />
          {todo.text}
        </div>
      ))}
    </div>
  );
}
```

### 10.2 中级阶段（2-3个月）

#### Week 5-8: Next.js全栈开发

**学习目标**：
- ✅ 掌握App Router
- ✅ 理解Server/Client Components
- ✅ 熟悉API Routes

**实践任务**：
```typescript
// 任务：实现一个博客系统

// app/api/posts/route.ts
export async function GET() {
  const posts = await db.posts.findMany();
  return Response.json(posts);
}

export async function POST(request: Request) {
  const body = await request.json();
  const post = await db.posts.create({ data: body });
  return Response.json(post);
}

// app/posts/page.tsx
async function PostsPage() {
  const posts = await fetch("/api/posts").then(r => r.json());

  return (
    <div>
      {posts.map(post => (
        <article key={post.id}>
          <h2>{post.title}</h2>
          <p>{post.content}</p>
        </article>
      ))}
    </div>
  );
}
```

#### Week 9-12: 状态管理与数据获取

**学习目标**：
- ✅ 掌握Zustand
- ✅ 熟悉SWR
- ✅ 理解数据缓存策略

**实践任务**：
```typescript
// 任务：实现用户状态管理

// store/user.ts
type UserState = {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
};

export const useUserStore = create<UserState>((set) => ({
  user: null,
  login: (user) => set({ user }),
  logout: () => set({ user: null }),
}));

// hooks/use-user.ts
export function useUser() {
  const { data, error } = useSWR("/api/user", fetcher);

  useEffect(() => {
    if (data) {
      useUserStore.getState().login(data);
    }
  }, [data]);

  return { user: data, error, isLoading: !data && !error };
}
```

### 10.3 高级阶段（3-4个月）

#### Week 13-16: AI集成与流式响应

**学习目标**：
- ✅ 掌握AI SDK
- ✅ 理解流式响应
- ✅ 熟悉Mastra框架

**实践任务**：
```typescript
// 任务：实现自定义AI Agent

// agents/code-generator.ts
export const CodeGeneratorAgent = new Agent({
  name: "CodeGeneratorAgent",
  instructions: "你是一个代码生成专家...",
  model: deepseek("deepseek-chat"),
  tools: {
    GenerateCodeTool,
    ValidateCodeTool
  }
});

// tools/generate-code.ts
export const GenerateCodeTool = createTool({
  id: "GenerateCode",
  description: "生成代码",
  inputSchema: z.object({
    language: z.enum(["typescript", "python", "go"]),
    description: z.string()
  }),
  execute: async ({ context }) => {
    const code = await generateCode(context);
    return { code };
  }
});
```

#### Week 17-20: 高级模式与架构

**学习目标**：
- ✅ 掌握设计模式
- ✅ 理解微前端
- ✅ 熟悉性能优化

**实践任务**：
```typescript
// 任务：实现插件系统

interface Plugin {
  name: string;
  init: (app: App) => void;
  destroy: () => void;
}

class PluginSystem {
  private plugins: Map<string, Plugin> = new Map();

  register(plugin: Plugin) {
    this.plugins.set(plugin.name, plugin);
    plugin.init(this.app);
  }

  unregister(name: string) {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.destroy();
      this.plugins.delete(name);
    }
  }
}
```

### 10.4 进阶方向

#### 方向1：全栈架构师
- 微服务架构
- 数据库设计
- DevOps/CI/CD
- 系统设计

#### 方向2：前端专家
- 性能优化
- 可访问性
- PWA
- Web Components

#### 方向3：AI工程师
- LLM应用开发
- Prompt Engineering
- RAG系统
- Agent开发

### 10.5 学习资源

**官方文档**：
- TypeScript: https://www.typescriptlang.org/docs/
- React: https://react.dev/
- Next.js: https://nextjs.org/docs
- Zustand: https://github.com/pmndrs/zustand
- SWR: https://swr.vercel.app/

**推荐书籍**：
- 《TypeScript编程》
- 《React设计模式与最佳实践》
- 《深入浅出Next.js》

**实战项目**：
1. 个人博客系统
2. 任务管理应用
3. 实时聊天应用
4. AI助手应用
5. 课程管理系统（Knowgen Agent）

---

## 总结

通过深入学习Knowgen Agent项目，你已经掌握了：

### ✅ TypeScript核心
- 类型系统、泛型、工具类型
- 类型安全的最佳实践
- 与React/Next.js的集成

### ✅ React 19
- Hooks深度应用
- 组件设计模式
- 性能优化技巧

### ✅ Next.js App Router
- 服务端/客户端组件
- API Routes
- 数据获取策略

### ✅ 状态管理
- Zustand全局状态
- SWR数据缓存
- AI SDK对话状态

### ✅ AI集成
- Mastra框架
- Agent系统
- 流式响应
- 工具开发

### ✅ 实战技能
- 视频生成流程
- 音视频处理
- 多模态AI应用
- 项目架构设计

**下一步**：
1. 深入研究项目中的某个模块
2. 尝试添加新功能
3. 优化现有代码
4. 构建自己的AI应用

**记住**：编程是一门实践的艺术，只有不断动手写代码，才能真正掌握这些技术。从简单的功能开始，逐步挑战更复杂的需求，你会发现自己的进步超乎想象！

🚀 Happy Coding!
