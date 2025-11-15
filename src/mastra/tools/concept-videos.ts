import { createTool } from "@mastra/core/tools";
import z from "zod";
import { ToolCallOptions } from "ai";
import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";

// 概念定义
interface Concept {
  title: string;
  description: string;
  videoPrompt: string;
}

// 视频结果
interface VideoResult {
  url: string;
  thumbnail: string;
}

/**
 * 带重试机制的fetch
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 3,
  initialDelay = 3000
): Promise<Response> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      return response;
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, i);
        console.log(`请求失败，${delay}ms后重试... (${i + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

/**
 * 轮询异步视频任务结果
 */
async function handleAsyncVideoTask(taskId: string): Promise<VideoResult> {
  const ZHIPU_API_KEY = process.env.ZHIPU_API_KEY;
  const zhipuHeaders = {
    Authorization: `Bearer ${ZHIPU_API_KEY}`,
    "Content-Type": "application/json",
  };
  const maxAttempts = 120; // 最多轮询10分钟
  const pollInterval = 5000; // 每5秒轮询一次

  console.log(`开始轮询视频任务: ${taskId}`);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, pollInterval));

    const statusResponse = await fetchWithRetry(
      `https://open.bigmodel.cn/api/paas/v4/async-result/${taskId}`,
      {
        method: "GET",
        headers: zhipuHeaders,
      },
      2,
      3000
    );

    if (!statusResponse.ok) {
      console.warn(`查询任务状态失败: ${statusResponse.status}，继续轮询...`);
      continue;
    }

    const data = await statusResponse.json();
    console.log(`轮询${attempt + 1}/${maxAttempts}:`, data.task_status);

    // 调试: 输出完整响应数据
    if (attempt === 0 || attempt % 10 === 0) {
      console.log(`完整响应数据:`, JSON.stringify(data, null, 2));
    }

    if (data.task_status === "SUCCESS") {
      // 从 video_result 数组中获取视频信息
      const videoResult = data.video_result?.[0] || {};
      return {
        url: videoResult.url || data.video_url || data.result?.video_url,
        thumbnail:
          videoResult.cover_image_url ||
          data.cover_image_url ||
          data.result?.cover_image_url ||
          videoResult.url,
      };
    }

    if (data.task_status === "FAIL" || data.task_status === "FAILED") {
      throw new Error(`视频生成失败: ${data.error || JSON.stringify(data)}`);
    }
  }

  throw new Error("视频生成超时");
}

/**
 * 使用豆包生成视频
 */
async function generateVideoWithDoubao(prompt: string): Promise<VideoResult> {
  console.log(`使用豆包生成视频: ${prompt}`);
  const DOUBAO_API_KEY = process.env.DOUBAO_API_KEY;

  const doubaoHeaders = {
    Authorization: `Bearer ${DOUBAO_API_KEY}`,
    "Content-Type": "application/json",
  };

  // 创建视频生成任务
  const response = await fetchWithRetry(
    "https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks",
    {
      method: "POST",
      headers: doubaoHeaders,
      body: JSON.stringify({
        model: "doubao-seedance-1-0-pro-250528",
        content: [
          {
            type: "text",
            text: prompt,
          },
        ],
      }),
    },
    3,
    5000
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `创建豆包视频任务失败: ${response.status} ${response.statusText} - ${
        errorData.error?.message || "未知错误"
      }`
    );
  }

  const result = await response.json();
  const taskId = result.id;

  if (!taskId) {
    throw new Error(`无法获取豆包任务ID: ${JSON.stringify(result)}`);
  }

  console.log(`豆包视频任务ID: ${taskId}，开始轮询结果...`);

  // 轮询任务状态
  const maxAttempts = 120; // 最多轮询10分钟
  const pollInterval = 5000; // 每5秒轮询一次

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, pollInterval));

    const statusResponse = await fetchWithRetry(
      `https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/${taskId}`,
      {
        method: "GET",
        headers: doubaoHeaders,
      },
      2,
      3000
    );

    if (!statusResponse.ok) {
      console.warn(
        `查询豆包任务状态失败: ${statusResponse.status}，继续轮询...`
      );
      continue;
    }

    const data = await statusResponse.json();
    console.log(`豆包轮询${attempt + 1}/${maxAttempts}:`, data.status);

    if (data.status === "succeeded") {
      const videoUrl = data.content?.video_url;
      if (!videoUrl) {
        throw new Error(`无法获取豆包视频URL: ${JSON.stringify(data)}`);
      }
      console.log(`豆包视频生成完成: ${videoUrl}`);
      return {
        url: videoUrl,
        thumbnail: videoUrl, // 豆包暂时使用视频URL作为缩略图
      };
    }

    if (data.status === "failed") {
      throw new Error(
        `豆包视频生成失败: ${data.error || JSON.stringify(data)}`
      );
    }
  }

  throw new Error("豆包视频生成超时");
}

/**
 * 生成单个概念视频（带降级策略）
 */
async function generateConceptVideo(concept: Concept): Promise<VideoResult> {
  console.log(`生成概念视频: ${concept.title}`);
  console.log(`视频提示词: ${concept.videoPrompt}`);

  const ZHIPU_API_KEY = process.env.ZHIPU_API_KEY;
  const zhipuHeaders = {
    Authorization: `Bearer ${ZHIPU_API_KEY}`,
    "Content-Type": "application/json",
  };

  const DOUBAO_API_KEY = process.env.DOUBAO_API_KEY;

  const doubaoHeaders = {
    Authorization: `Bearer ${DOUBAO_API_KEY}`,
    "Content-Type": "application/json",
  };

  // 策略1: 优先使用智谱AI（如果配置了）
  if (ZHIPU_API_KEY) {
    try {
      console.log("尝试使用智谱AI生成视频...");
      const response = await fetchWithRetry(
        "https://open.bigmodel.cn/api/paas/v4/videos/generations",
        {
          method: "POST",
          headers: zhipuHeaders,
          body: JSON.stringify({
            model: "cogvideox-3",
            prompt: concept.videoPrompt,
            quality: "speed",
            with_audio: false,
            size: "1280x720",
            fps: 30,
            duration: 5,
            watermark_enabled: true,
          }),
        },
        3,
        5000
      );

      if (response.ok) {
        const result = await response.json();
        const taskId = result.id || result.task_id;
        if (taskId) {
          console.log(`智谱AI视频任务ID: ${taskId}，开始轮询结果...`);
          const videoResult = await handleAsyncVideoTask(taskId);
          console.log(`智谱AI视频生成完成: ${videoResult.url}`);
          return videoResult;
        }
      }
    } catch (error) {
      console.warn(`智谱AI视频生成失败，尝试使用豆包...`, error);
    }
  }

  // 策略2: 降级使用豆包（如果配置了）
  if (DOUBAO_API_KEY) {
    try {
      console.log("使用豆包生成视频...");
      return await generateVideoWithDoubao(concept.videoPrompt);
    } catch (error) {
      console.error(`豆包视频生成失败:`, error);
      throw error;
    }
  }

  throw new Error("所有视频生成服务均不可用，请检查 API Key 配置");
}

/**
 * 使用 AI 模型生成生动的视频提示词
 */
async function generateVideoPromptWithAI(
  concept: string,
  sectionTitle: string,
  sectionDescription: string,
  sectionGoal: string
): Promise<string> {
  try {
    const model = getModel();

    const prompt = `你是一个专业的视频脚本创作专家。根据以下教学内容，生成一个生动、引人入胜的视频提示词（Video Prompt）。

## 教学内容
- 章节标题: ${sectionTitle}
- 章节描述: ${sectionDescription}
- 教学目标: ${sectionGoal}
- 核心概念: ${concept}

## 要求
1. 视频长度：5秒
2. 画面风格：现代、专业、教育性强
3. 内容要求：
   - 围绕核心概念展开
   - 使用生动的视觉元素（图表、动画、实例等）
   - 能够传递价值，帮助学习者理解概念
   - 画面美观、配色协调
   - 包含真实场景或抽象可视化

4. 技术要求：
   - 1080P高清质量
   - 平滑的过渡和动画
   - 清晰的焦点和构图
   - 不要文字覆盖层

请直接输出英文视频提示词（100-150词），不要包含其他解释。提示词应该具有电影感和教育性。

示例格式：
"A captivating educational video showing [具体场景]. [详细描述视觉元素]. Use [颜色/风格] with [技术特点]. Show [展示内容] in a way that [传递的价值]. Professional quality, 1080P, smooth transitions."`;

    // 使用 Agent 生成文本
    const agent = new Agent({
      name: "video-prompt-generator",
      instructions:
        "你是一个专业的视频脚本创作专家。请直接输出英文视频提示词，不要包含其他解释。",
      model,
    });

    const result = await agent.generate([
      {
        role: "user",
        content: prompt,
      },
    ]);

    return result.text.trim();
  } catch (error) {
    console.warn(`AI 生成视频提示词失败，使用默认模板:`, error);
    // 降级：使用默认模板
    return `An engaging educational video explaining ${concept}. Show clear visual demonstrations, real-world examples, and dynamic animations. Use modern design with vibrant colors, smooth transitions, and professional cinematography. 1080P quality, no text overlays.`;
  }
}

/**
 * 分析教学内容并提取核心概念
 */
async function extractConcepts(
  sectionTitle: string,
  sectionDescription: string,
  sectionGoal: string
): Promise<Concept[]> {
  // 提取关键句子作为概念
  const sentences = sectionDescription
    .split(/[，。！？、；]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 5 && s.length < 50);

  // 根据内容长度决定概念数量（1-3个）
  const conceptCount = Math.min(
    Math.max(1, Math.floor(sentences.length / 2)),
    3
  );

  const concepts: Concept[] = [];

  for (let i = 0; i < conceptCount; i++) {
    const sentence = sentences[i] || sectionTitle;

    // 提取概念核心（去除修饰词）
    const conceptCore = sentence
      .replace(/^(了解|学习|掌握|理解|认识|探索|发现)/, "")
      .replace(/的(重要性|意义|作用|方法|原理|概念)$/, "")
      .trim();

    const conceptTitle = conceptCore.length > 0 ? conceptCore : sentence;

    // 使用 AI 生成视频提示词
    console.log(`为概念 "${conceptTitle}" 生成视频提示词...`);
    const videoPrompt = await generateVideoPromptWithAI(
      conceptTitle,
      sectionTitle,
      sectionDescription,
      sectionGoal
    );
    console.log(`生成的提示词: ${videoPrompt}`);

    concepts.push({
      title: `${sectionTitle} - ${conceptTitle}`,
      description: sentence,
      videoPrompt,
    });

    // 避免API频率限制，生成下一个提示词前等待1秒
    if (i < conceptCount - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return concepts;
}

/**
 * 概念视频生成工具
 */
export const ConceptVideosTool = createTool({
  id: "ConceptVideos",
  description: "分析教学内容，提取1-3个核心概念，并为每个概念生成教学动画视频",
  inputSchema: z.object({
    sectionTitle: z.string().describe("章节标题"),
    sectionDescription: z.string().describe("章节描述"),
    sectionGoal: z.string().describe("教学目标"),
  }),
  outputSchema: z.object({
    concepts: z.array(
      z.object({
        title: z.string().describe("概念标题"),
        description: z.string().describe("概念描述"),
        videoUrl: z.string().describe("视频URL"),
        thumbnail: z.string().describe("缩略图URL"),
      })
    ),
  }),
  execute: async ({ context }, { abortSignal }: ToolCallOptions) => {
    const { sectionTitle, sectionDescription, sectionGoal } = context;

    console.log("开始生成概念视频:", sectionTitle);

    try {
      // 1. 提取核心概念（使用 AI 生成动态视频提示词）
      const concepts = await extractConcepts(
        sectionTitle,
        sectionDescription,
        sectionGoal
      );
      console.log(`已提取${concepts.length}个核心概念`);

      // 2. 为每个概念生成视频
      const results = [];
      for (let i = 0; i < concepts.length; i++) {
        const concept = concepts[i];
        console.log(`正在生成第${i + 1}个概念视频: ${concept.title}`);

        try {
          const videoResult = await generateConceptVideo(concept);
          results.push({
            title: concept.title,
            description: concept.description,
            videoUrl: videoResult.url,
            thumbnail: videoResult.thumbnail,
          });
          console.log(`第${i + 1}个概念视频生成完成`);

          // 避免API频率限制，等待3秒
          if (i < concepts.length - 1) {
            console.log("等待3秒后生成下一个视频...");
            await new Promise((resolve) => setTimeout(resolve, 3000));
          }
        } catch (error) {
          console.error(`生成概念视频失败: ${concept.title}`, error);
          // 继续生成其他概念的视频
        }
      }

      if (results.length === 0) {
        throw new Error("所有概念视频生成失败");
      }

      console.log(`概念视频生成完成，共${results.length}个视频`);

      return {
        concepts: results,
      };
    } catch (error) {
      console.error("概念视频生成失败:", error);
      throw error;
    }
  },
});
