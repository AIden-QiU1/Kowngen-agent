import { createTool } from "@mastra/core";
import z from "zod";
import { ToolCallOptions } from "ai";
import path from "path";
import fs from "fs";

// ModelScope配置
const MODELSCOPE_BASE_URL = process.env.MODELSCOPE_BASE_URL || "https://api-inference.modelscope.cn/v1";
const MODELSCOPE_API_KEY = process.env.MODELSCOPE_API_KEY;

// IndexTTS-2 Gradio API配置
const INDEXTTS_BASE_URL = "https://xmccln-indextts-2-demo.ms.show";

interface TTSGenerationResult {
  audioPath: string;
  audioUrl: string;
  duration: number;
}

/**
 * 调用IndexTTS-2 Gradio API生成语音
 * @param text 要合成的文本
 * @param referenceAudioUrl 音色参考音频URL（可选）
 * @returns 生成的音频信息
 */
async function generateSpeech(
  text: string,
  referenceAudioUrl?: string
): Promise<TTSGenerationResult> {
  console.log(`开始生成TTS音频，文本长度: ${text.length}字`);

  // 第一步：调用/call/gen_single发起生成任务
  const formData = new FormData();

  // 构建请求参数数组
  const requestData = [
    "与音色参考音频相同",  // emo_control_method
    referenceAudioUrl || null,  // prompt (音色参考音频)
    text,                       // text - 要合成的文本
    null,                       // emo_ref_path - 情感参考音频
    0.8,                        // emo_weight - 情感权重
    0, 0, 0, 0, 0, 0, 0, 0,    // vec1-8 - 情感向量（喜怒哀惧厌恶低落惊喜平静）
    "",                         // emo_text - 情感描述文本
    false,                      // emo_random - 情感随机采样
    120,                        // max_tokens_per_sentence - 分句最大Token数
    true,                       // do_sample
    0.8,                        // top_p
    30,                         // top_k
    0.8,                        // temperature
    0,                          // length_penalty
    3,                          // num_beams
    10,                         // repetition_penalty
    1500                        // max_mel_tokens
  ];

  formData.append("data", JSON.stringify(requestData));

  console.log("发起TTS生成请求...");
  const callResponse = await fetch(`${INDEXTTS_BASE_URL}/call/gen_single`, {
    method: "POST",
    body: formData,
  });

  if (!callResponse.ok) {
    throw new Error(`TTS任务创建失败: ${callResponse.status} ${callResponse.statusText}`);
  }

  const callResult = await callResponse.json();
  const eventId = callResult.event_id;

  if (!eventId) {
    throw new Error(`未获取到event_id: ${JSON.stringify(callResult)}`);
  }

  console.log(`TTS任务已创建，event_id: ${eventId}，开始轮询结果...`);

  // 第二步：轮询任务结果
  let attempts = 0;
  const maxAttempts = 60; // 最多等待5分钟（60次 × 5秒）

  while (attempts < maxAttempts) {
    await new Promise(resolve => setTimeout(resolve, 5000)); // 等待5秒
    attempts++;

    const statusResponse = await fetch(`${INDEXTTS_BASE_URL}/call/gen_single/${eventId}`);

    if (!statusResponse.ok) {
      console.warn(`查询TTS状态失败: ${statusResponse.status}，继续等待...`);
      continue;
    }

    const statusData = await statusResponse.json();
    console.log(`TTS状态检查 (${attempts}/${maxAttempts}):`, statusData.status);

    if (statusData.status === "complete") {
      // 任务完成，提取音频URL
      const audioUrl = statusData.data?.[0]?.url || statusData.data?.[0];

      if (!audioUrl) {
        throw new Error(`TTS生成完成但未获取到音频URL: ${JSON.stringify(statusData)}`);
      }

      console.log(`TTS音频生成成功: ${audioUrl}`);

      // 下载音频到本地
      const audioResponse = await fetch(audioUrl);
      if (!audioResponse.ok) {
        throw new Error(`下载音频失败: ${audioResponse.status}`);
      }

      const audioBuffer = await audioResponse.arrayBuffer();

      // 保存到临时目录
      const tempDir = path.join(process.cwd(), "temp_audio");
      await fs.promises.mkdir(tempDir, { recursive: true });

      const audioFileName = `tts_${Date.now()}.wav`;
      const audioPath = path.join(tempDir, audioFileName);

      await fs.promises.writeFile(audioPath, Buffer.from(audioBuffer));
      console.log(`音频已保存到: ${audioPath}`);

      // 获取音频时长（简单估算：假设16kHz采样率）
      const audioDuration = Math.ceil(audioBuffer.byteLength / (16000 * 2)); // 粗略估算

      return {
        audioPath,
        audioUrl,
        duration: audioDuration
      };
    } else if (statusData.status === "failed" || statusData.status === "error") {
      throw new Error(`TTS生成失败: ${statusData.error || JSON.stringify(statusData)}`);
    }

    // 状态为processing或pending，继续等待
  }

  throw new Error(`TTS生成超时，超过${maxAttempts * 5}秒未完成`);
}

/**
 * 使用ModelScope多模态模型分析视频并生成配音脚本
 * 使用Qwen2.5-VL模型理解视频内容并生成合适的解说词
 */
async function generateVoiceoverScript(params: {
  videoUrl: string;
  type: "intro" | "concept" | "demo" | "summary";
  sectionTitle: string;
  sectionDescription: string;
  sectionGoal: string;
  keyPoints?: string[];
  sectionContent?: string;  // 新增：章节详细文案内容
}): Promise<string> {
  const { videoUrl, type, sectionTitle, sectionDescription, sectionGoal, keyPoints, sectionContent } = params;

  console.log(`使用Qwen2.5-VL分析${type}视频并生成配音脚本...`);

  // 构建系统提示词
  const systemPrompt = `你是一个专业的教育视频配音脚本撰写专家。
请根据视频内容和教学目标，生成一段简洁、清晰的中文配音脚本。

要求：
1. 配音时长控制在8-12秒以内（约25-40字）
2. 语言简洁明了，适合口语表达
3. 突出教学重点，帮助学生理解
4. 语气亲切自然，富有感染力
5. 只输出配音文本，不要其他内容`;

  // 根据视频类型构建用户提示词
  let userPrompt = "";
  const contentContext = sectionContent ? `\n章节文案内容：${sectionContent}\n` : "";

  switch (type) {
    case "intro":
      userPrompt = `这是章节《${sectionTitle}》的引入视频。
章节描述：${sectionDescription}${contentContext}
请根据视频画面和章节内容，生成一段吸引人的开场配音，激发学生的学习兴趣。配音需要与视频画面和教学内容紧密结合。`;
      break;

    case "concept":
      userPrompt = `这是核心概念讲解视频。
章节：${sectionTitle}
概念：${sectionDescription}${contentContext}
请根据视频画面和章节内容，生成配音简明扼要地解释视频中展示的核心概念。配音需要准确传达教学要点。`;
      break;

    case "demo":
      userPrompt = `这是实际应用演示视频。
章节：${sectionTitle}
目标：${sectionGoal}${contentContext}
请根据视频画面和章节内容，生成配音引导学生理解视频中的应用场景。配音需要结合具体案例进行讲解。`;
      break;

    case "summary":
      const points = keyPoints?.join("、") || sectionGoal;
      userPrompt = `这是知识点总结视频。
章节：${sectionTitle}
要点：${points}${contentContext}
请根据视频画面和章节内容，生成配音帮助学生回顾关键知识点。配音需要简洁清晰，便于记忆。`;
      break;
  }

  // 调用ModelScope API
  // 根据官方文档: https://modelscope.cn/models/Qwen/Qwen2.5-VL-7B-Instruct
  // video字段应该是字符串(URL或本地路径),不是数组
  // 可选参数: max_pixels控制分辨率, fps控制帧采样率(推荐1.0-2.0)
  const response = await fetch(`${MODELSCOPE_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${MODELSCOPE_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "Qwen/Qwen2.5-VL-7B-Instruct",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: [
            {
              type: "video",
              video: videoUrl,              // 修正:字符串格式,不是数组
              max_pixels: 720 * 1280,       // 720p高清分辨率,保证视频分析质量
              fps: 3.0                       // 每秒采样1帧(5-10秒视频约5-10帧)
            },
            {
              type: "text",
              text: userPrompt
            }
          ]
        }
      ],
      max_tokens: 150,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`ModelScope API调用失败: ${response.status} - ${JSON.stringify(errorData)}`);
  }

  const result = await response.json();
  const script = result.choices?.[0]?.message?.content;

  if (!script) {
    throw new Error(`未获取到配音脚本: ${JSON.stringify(result)}`);
  }

  console.log(`生成的配音脚本: ${script}`);
  return script.trim();
}

export const IndexTTSTool = createTool({
  id: "IndexTTS",
  description: "使用IndexTTS-2模型为视频片段生成高质量中文配音",
  inputSchema: z.object({
    text: z.string().describe("要转换为语音的文本"),
    referenceAudioUrl: z.string().optional().describe("音色参考音频URL（可选）")
  }),
  outputSchema: z.object({
    audioPath: z.string().describe("生成的音频文件本地路径"),
    audioUrl: z.string().describe("生成的音频URL"),
    duration: z.number().describe("音频时长（秒）")
  }),
  execute: async (
    { context },
    { abortSignal }: ToolCallOptions
  ) => {
    const { text, referenceAudioUrl } = context;

    try {
      const result = await generateSpeech(text, referenceAudioUrl);
      return result;
    } catch (error) {
      console.error("TTS生成失败:", error);
      throw error;
    }
  },
});

// 导出辅助函数供其他工具使用
export { generateSpeech, generateVoiceoverScript };
