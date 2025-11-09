import { createTool } from "@mastra/core";
import z from "zod";
import { ToolCallOptions } from "ai";
import path from "path";
import fs from "fs";
import { Bash } from "./bash";
import { generateSpeech, generateVoiceoverScript } from "./index-tts";

// 从环境变量获取配置
const ZHIPU_API_KEY = process.env.ZHIPU_API_KEY;

// 智谱AI API公共请求头
const zhipuHeaders = {
  "Authorization": `Bearer ${ZHIPU_API_KEY}`,
  "Content-Type": "application/json"
};

// 带指数退避的重试助手函数
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries: number = 3,
  baseDelay: number = 2000
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);

      // 处理429错误（频率限制）
      if (response.status === 429) {
        if (attempt < maxRetries) {
          const delay = baseDelay * Math.pow(2, attempt);
          console.log(`API频率限制(429)，等待 ${delay/1000} 秒后重试...（尝试 ${attempt + 1}/${maxRetries}）`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        throw new Error(`API频率限制，已达最大重试次数: ${response.status} ${response.statusText}`);
      }

      return response;
    } catch (error) {
      if (attempt < maxRetries && (error instanceof TypeError || (error as any).code === 'ECONNRESET')) {
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`网络错误，等待 ${delay/1000} 秒后重试...（尝试 ${attempt + 1}/${maxRetries}）`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw new Error('重试失败');
}

interface VideoSegment {
  type: "intro" | "concept" | "demo" | "summary";
  prompt: string;
  order: number;
}

interface VideoWithAudio {
  videoPath: string;
  audioPath: string;
  type: string;
  order: number;
}

// 生成教育视频的提示词模板，确保风格一致性
// cogvideox-3模型生成的视频时长由模型自动决定（通常5-10秒）
const generateVideoPrompt = (
  type: VideoSegment["type"],
  sectionTitle: string,
  sectionDescription: string,
  sectionGoal: string,
  keyPoints?: string[]
): string => {
  const baseStyle = "教育动画视频，简洁现代风格，柔和配色，清晰的视觉层次，适合教学场景，白色背景，蓝色主色调";

  switch (type) {
    case "intro":
      return `${baseStyle}：章节标题《${sectionTitle}》的动态引入动画，包含标题文字展示和简洁的视觉元素，建立学习期待`;

    case "concept":
      return `${baseStyle}：核心概念可视化演示，${sectionDescription}的抽象概念转化为具体图像，重点突出知识要点，简洁图标和文字说明`;

    case "demo":
      return `${baseStyle}：实际应用场景展示，${sectionGoal}的具体应用演示，贴近生活的实例，增强理解，流程化展示`;

    case "summary":
      const points = keyPoints?.join("、") || sectionGoal;
      return `${baseStyle}：知识点总结回顾，${points}的要点可视化展示，帮助学生记忆和巩固，要点列表式展示`;

    default:
      return `${baseStyle}：${sectionTitle}教学视频`;
  }
};

// 分解章节内容为4个视频片段
async function decomposeChapterToSegments(params: {
  sectionTitle: string;
  sectionDescription: string;
  sectionGoal: string;
  mode: string;
  keyPoints?: string[];
}): Promise<VideoSegment[]> {
  const { sectionTitle, sectionDescription, sectionGoal, mode, keyPoints } = params;

  return [
    {
      type: "intro",
      prompt: generateVideoPrompt("intro", sectionTitle, sectionDescription, sectionGoal, keyPoints),
      order: 0
    },
    {
      type: "concept",
      prompt: generateVideoPrompt("concept", sectionTitle, sectionDescription, sectionGoal, keyPoints),
      order: 1
    },
    {
      type: "demo",
      prompt: generateVideoPrompt("demo", sectionTitle, sectionDescription, sectionGoal, keyPoints),
      order: 2
    },
    {
      type: "summary",
      prompt: generateVideoPrompt("summary", sectionTitle, sectionDescription, sectionGoal, keyPoints),
      order: 3
    }
  ];
}

// 处理异步视频任务
async function handleAsyncVideoTask(taskId: string): Promise<{ url: string; thumbnail: string }> {
  while (true) {
    const result = await fetchWithRetry(`https://open.bigmodel.cn/api/paas/v4/async-result/${taskId}`, {
      method: "GET",
      headers: zhipuHeaders,
    }, 2, 3000); // 查询状态时使用较短的重试延迟

    if (!result.ok) {
      throw new Error(`检查视频任务状态失败: ${result.status} ${result.statusText}`);
    }

    const data = await result.json();

    if (data.task_status === "SUCCESS") {
      // 从 video_result 数组中获取视频信息
      const videoResult = data.video_result?.[0] || {};
      return {
        url: videoResult.url || data.video_url || data.result?.video_url,
        thumbnail: videoResult.cover_image_url || data.cover_image_url || data.result?.cover_image_url || videoResult.url
      };
    } else if (data.task_status === "FAIL" || data.task_status === "FAILED") {
      throw new Error(`智谱视频生成失败: ${data.error_msg || data.message || "未知错误"}`);
    } else if (data.task_status === "PROCESSING") {
      console.log(`视频生成中，等待15秒后再次检查...`);
      await new Promise((resolve) => setTimeout(resolve, 15000));
    } else {
      console.log(`任务状态: ${data.task_status}，继续等待...`);
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }

  }
}

// 生成单个视频片段
async function generateVideoSegment(segment: VideoSegment): Promise<{ url: string; thumbnail: string; order: number }> {
  console.log(`生成${segment.type}视频片段:`, segment.prompt);

  // 使用智谱AI CogVideoX模型生成视频（带重试机制）
  console.log(`使用智谱CogVideoX-3生成${segment.type}视频片段...`);

  const response = await fetchWithRetry("https://open.bigmodel.cn/api/paas/v4/videos/generations", {
    method: "POST",
    headers: zhipuHeaders,
    body: JSON.stringify({
      model: "cogvideox-3",
      prompt: segment.prompt,
      quality: "quality",        // 优先质量模式
      with_audio: false,         // 先不包含音频，我们会用TTS单独添加
      size: "1920x1080",        // 1080P分辨率
      fps: 30,                  // 30帧/秒
      user_id: "knowgen_agent"
    }),
  }, 3, 5000); // 最多重试3次，初始延迟5秒

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`创建${segment.type}视频任务失败: ${response.status} ${response.statusText} - ${errorData.error?.message || '未知错误'}`);
  }

  console.log(`CogVideoX任务创建成功，处理响应...`);
  const result = await response.json();
  console.log(`${segment.type}视频生成响应:`, result);

  // 检查响应格式
  let videoUrl, thumbnail;

  // 智谱AI返回的字段是 id（任务ID），而不是 task_id
  const taskId = result.id || result.task_id;

  if (taskId) {
    // 智谱AI使用异步任务模式
    console.log(`视频任务ID: ${taskId}，开始轮询结果...`);
    const videoResult = await handleAsyncVideoTask(taskId);
    videoUrl = videoResult.url;
    thumbnail = videoResult.thumbnail;
  } else if (result.video_url) {
    // 直接返回视频URL
    videoUrl = result.video_url;
    thumbnail = result.cover_image_url || videoUrl;
  } else {
    throw new Error(`无法解析视频生成响应: ${JSON.stringify(result)}`);
  }

  return {
    url: videoUrl,
    thumbnail: thumbnail,
    order: segment.order
  };
}

// 为视频片段添加配音
async function addVoiceoverToVideo(params: {
  videoUrl: string;
  segment: VideoSegment;
  sectionTitle: string;
  sectionDescription: string;
  sectionGoal: string;
  keyPoints?: string[];
  sectionContent?: string;  // 新增：章节详细文案
  tempDir: string;
  order: number;
}): Promise<{ videoPath: string; audioPath: string; type: string; order: number }> {
  const { videoUrl, segment, sectionTitle, sectionDescription, sectionGoal, keyPoints, sectionContent, tempDir, order } = params;

  console.log(`为${segment.type}视频片段添加配音...`);

  // 1. 使用多模态模型分析视频并生成配音脚本
  const voiceoverScript = await generateVoiceoverScript({
    videoUrl,
    type: segment.type,
    sectionTitle,
    sectionDescription,
    sectionGoal,
    keyPoints,
    sectionContent  // 传递章节文案内容
  });

  console.log(`配音脚本: ${voiceoverScript}`);

  // 2. 下载视频到本地
  const videoFileName = `video_${order}.mp4`;
  const videoPath = path.join(tempDir, videoFileName);

  const videoResponse = await fetch(videoUrl);
  if (!videoResponse.ok) {
    throw new Error(`下载视频失败: ${videoResponse.status}`);
  }

  const videoBuffer = await videoResponse.arrayBuffer();
  await fs.promises.writeFile(videoPath, Buffer.from(videoBuffer));
  console.log(`视频已下载: ${videoPath}`);

  // 3. 调用TTS生成配音
  const ttsResult = await generateSpeech(voiceoverScript);
  console.log(`配音生成成功: ${ttsResult.audioPath}`);

  // 4. 使用FFmpeg合成视频和音频
  const outputFileName = `video_with_audio_${order}.mp4`;
  const outputPath = path.join(tempDir, outputFileName);

  // FFmpeg命令：合成视频和音频，音频时长短于视频时会循环，长于视频会被截断
  const ffmpegCommand = `ffmpeg -i "${videoPath}" -i "${ttsResult.audioPath}" -c:v copy -c:a aac -b:a 128k -map 0:v:0 -map 1:a:0 -shortest "${outputPath}"`;

  console.log(`执行FFmpeg合成命令: ${ffmpegCommand}`);

  const bashResult = await Bash.execute(
    { context: { command: ffmpegCommand, directory: tempDir }, runtimeContext: {} },
    { abortSignal: new AbortController().signal }
  );

  if (!bashResult.includes("Exit Code: 0")) {
    throw new Error(`FFmpeg合成失败: ${bashResult}`);
  }

  console.log(`视频和音频合成成功: ${outputPath}`);

  return {
    videoPath: outputPath,
    audioPath: ttsResult.audioPath,
    type: segment.type,
    order
  };
}

// 使用FFmpeg拼接带音频的视频片段，确保无缝衔接
async function concatVideosWithAudio(
  videosWithAudio: VideoWithAudio[],
  tempDir: string,
  thumbnail: string
): Promise<{ url: string; thumbnail: string; duration: number }> {
  // 按顺序排列视频
  const sortedVideos = videosWithAudio.sort((a, b) => a.order - b.order);

  console.log(`开始拼接${sortedVideos.length}个带音频的视频片段...`);

  // 创建concat文件列表
  const concatListPath = path.join(tempDir, "concat_list.txt");
  const concatListContent = sortedVideos
    .map(video => `file '${video.videoPath}'`)
    .join('\n');
  await fs.promises.writeFile(concatListPath, concatListContent);

  // 输出文件路径
  const outputFileName = `chapter_video_${Date.now()}.mp4`;
  const outputPath = path.join(tempDir, outputFileName);

  // 使用FFmpeg拼接视频，保留音频
  const ffmpegCommand = `ffmpeg -f concat -safe 0 -i "${concatListPath}" -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 128k -movflags +faststart "${outputPath}"`;

  console.log("执行FFmpeg拼接命令:", ffmpegCommand);

  const bashResult = await Bash.execute(
    { context: { command: ffmpegCommand, directory: tempDir }, runtimeContext: {} },
    { abortSignal: new AbortController().signal }
  );

  if (!bashResult.includes("Exit Code: 0")) {
    throw new Error(`FFmpeg拼接失败: ${bashResult}`);
  }

  // 移动最终视频到public目录
  const publicDir = path.join(process.cwd(), "public", "videos");
  await fs.promises.mkdir(publicDir, { recursive: true });

  const finalOutputPath = path.join(publicDir, outputFileName);
  await fs.promises.copyFile(outputPath, finalOutputPath);

  // 返回公共访问URL
  const publicUrl = `/videos/${outputFileName}`;

  console.log("视频拼接成功:", publicUrl);

  // 估算总时长（假设每个片段8秒）
  const estimatedDuration = sortedVideos.length * 8;

  return {
    url: publicUrl,
    thumbnail: thumbnail,
    duration: estimatedDuration
  };
}

export const ChapterVideosTool = createTool({
  id: "ChapterVideos",
  description: "使用智谱CogVideoX-3为课程章节生成4段无缝衔接的高质量1080P教学视频，确保风格一致性",
  inputSchema: z.object({
    sectionTitle: z.string().describe("章节标题"),
    sectionDescription: z.string().describe("章节描述"),
    sectionGoal: z.string().describe("教学目标"),
    mode: z.enum(["course", "quiz"]).describe("章节模式"),
    keyPoints: z.array(z.string()).optional().describe("章节要点"),
    sectionContent: z.string().optional().describe("章节详细文案内容，用于生成更准确的配音")
  }),
  outputSchema: z.object({
    videoUrl: z.string().describe("拼接完成的完整视频URL"),
    thumbnail: z.string().describe("视频缩略图"),
    duration: z.number().describe("总时长(秒)")
  }),
  execute: async (
    { context },
    { abortSignal }: ToolCallOptions
  ) => {
    const { sectionTitle, sectionDescription, sectionGoal, mode, keyPoints, sectionContent } = context;

    // quiz模式（题目章节）不需要生成视频
    if (mode === "quiz") {
      console.log("题目章节跳过视频生成:", sectionTitle);
      throw new Error("题目章节不支持视频生成");
    }

    console.log("开始生成章节视频（含配音）:", sectionTitle);

    // 创建临时目录
    const tempDir = path.join(process.cwd(), "temp_videos", Date.now().toString());
    await fs.promises.mkdir(tempDir, { recursive: true });

    try {
      // 1. 分解章节内容为4个片段
      const segments = await decomposeChapterToSegments({
        sectionTitle,
        sectionDescription,
        sectionGoal,
        mode,
        keyPoints
      });

      console.log("已分解为", segments.length, "个视频片段");

      // 2. 顺序生成4个视频片段（避免API频繁调用）
      console.log("开始顺序生成视频片段...");
      const videos = [];
      for (const segment of segments) {
        try {
          console.log(`正在生成第${segment.order + 1}个视频片段（${segment.type}）...`);
          const video = await generateVideoSegment(segment);
          videos.push(video);
          console.log(`第${segment.order + 1}个视频片段生成完成`);

          // 在生成下一个片段前等待，避免API频率限制
          if (segment.order < segments.length - 1) {
            console.log("等待3秒后生成下一个片段...");
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
        } catch (error) {
          console.error(`生成${segment.type}片段失败:`, error);
          throw error;
        }
      }
      console.log("所有视频片段生成完成");

      // 3. 顺序为每个视频片段添加配音
      console.log("开始为视频添加配音...");
      const videosWithAudio = [];
      for (let index = 0; index < videos.length; index++) {
        const video = videos[index];
        const segment = segments[index];
        try {
          console.log(`正在为第${index + 1}个视频片段添加配音（${segment.type}）...`);
          const videoWithAudio = await addVoiceoverToVideo({
            videoUrl: video.url,
            segment: segment,
            sectionTitle,
            sectionDescription,
            sectionGoal,
            keyPoints,
            sectionContent,  // 传递章节文案内容
            tempDir,
            order: video.order
          });
          videosWithAudio.push(videoWithAudio);
          console.log(`第${index + 1}个视频片段配音添加完成`);
        } catch (error) {
          console.error(`为${segment.type}添加配音失败:`, error);
          throw error;
        }
      }
      console.log("所有配音添加完成");

      // 4. 拼接带音频的视频片段
      console.log("开始拼接最终视频...");
      const combinedVideo = await concatVideosWithAudio(
        videosWithAudio,
        tempDir,
        videos[0].thumbnail
      );
      console.log("视频拼接完成:", combinedVideo.url);

      return combinedVideo;

    } catch (error) {
      console.error("章节视频生成失败:", error);
      throw error;
    } finally {
      // 清理临时文件
      try {
        await fs.promises.rm(tempDir, { recursive: true, force: true });
        console.log("临时文件已清理");
      } catch (error) {
        console.warn("清理临时文件失败:", error);
      }
    }
  },
});