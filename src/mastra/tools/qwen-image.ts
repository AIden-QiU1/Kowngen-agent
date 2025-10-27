import { createTool } from "@mastra/core";
import z from "zod";

const getSizeByAspectRatio = (aspect_ratio: string): string => {
  let size = "";
  switch (aspect_ratio) {
    case "1:1":
      size = "1328x1328";
      break;
    case "16:9":
      size = "1664x928";
      break;
    case "9:16":
      size = "928x1664";
      break;
    case "4:3":
      size = "1472x1140";
      break;
    case "3:4":
      size = "1140x1472";
      break;
    case "3:2":
      size = "1584x1056";
      break;
    case "2:3":
      size = "1056x1584";
      break;
    default:
      throw new Error("Invalid aspect ratio");
  }
  return size;
};
export const ImageGeneration = createTool({
  id: "ImageGeneration",
  description: `使用 Qwen Image 模型生成图片

适合生成的场景:
人物,动物,建筑

不适合生成以下场景:
数据,表格,报表,文字类
 `,
  inputSchema: z.object({
    prompt: z.string().describe("图片生成提示词"),
    aspect_ratio: z
      .enum(["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"])
      .describe("图片尺寸")
      .default("1:1"),
  }),
  outputSchema: z.object({
    imageUrl: z.string().describe("生成的图片 URL"),
  }),
  execute: async ({ context: { prompt, aspect_ratio }, runtimeContext }) => {
    console.log("ImageGeneration", prompt);
    const baseUrl = "https://api-inference.modelscope.cn/";
    const apiKey = process.env.MODELSCOPE_API_KEY ?? "";

    const commonHeaders = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
    const size = getSizeByAspectRatio(aspect_ratio);
    // 创建图片生成任务
    const response = await fetch(`${baseUrl}v1/images/generations`, {
      method: "POST",
      headers: {
        ...commonHeaders,
        "X-ModelScope-Async-Mode": "true",
      },
      body: JSON.stringify({
        model: "Qwen/Qwen-Image",
        prompt: prompt,
        size: size,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `创建图片生成任务失败: ${response.status} ${response.statusText}`
      );
    }
    console.log("ImageGeneration response", response);
    const { task_id } = await response.json();

    // 轮询任务状态
    while (true) {
      const result = await fetch(`${baseUrl}v1/tasks/${task_id}`, {
        method: "GET",
        headers: {
          ...commonHeaders,
          "X-ModelScope-Task-Type": "image_generation",
        },
      });

      if (!result.ok) {
        throw new Error(
          `检查任务状态失败: ${result.status} ${result.statusText}`
        );
      }

      const data = await result.json();

      if (data.task_status === "SUCCEED") {
        return { imageUrl: data.output_images[0] };
      } else if (data.task_status === "FAILED") {
        throw new Error("图片生成失败");
      }

      // 等待 5 秒后再次轮询
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  },
});

export const qwenImageEditTool = createTool({
  id: "qwen-image-edit",
  description: "使用 Qwen Image 模型重绘图片",
  inputSchema: z.object({
    prompt: z.string().describe("图片生成提示词"),
    image_url: z.string().describe("要重绘的图片URL"),
    aspect_ratio: z
      .enum(["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"])
      .describe("图片尺寸")
      .optional()
      .default("1:1"),
  }),
  outputSchema: z.object({
    imageUrl: z.string().describe("生成的图片 URL"),
  }),
  execute: async ({ context, runtimeContext }) => {
    const { prompt, image_url, aspect_ratio } = context;
    console.log("qwen-image-edit", prompt);
    const size = getSizeByAspectRatio(aspect_ratio);
    const baseUrl =
      process.env.MODEL_SCOPE_BASE_URL ??
      "https://api-inference.modelscope.cn/";
    const apiKey = process.env.MODELSCOPE_API_KEY ?? "";

    const commonHeaders = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };

    // 创建图片生成任务
    const response = await fetch(`${baseUrl}v1/images/generations`, {
      method: "POST",
      headers: {
        ...commonHeaders,
        "X-ModelScope-Async-Mode": "true",
      },
      body: JSON.stringify({
        model: "Qwen/Qwen-Image-Edit",
        prompt: prompt,
        image: image_url,
        size: size,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `创建图片生成任务失败: ${response.status} ${response.statusText}`
      );
    }
    console.log("qwen-image-edit response", response);

    const { task_id } = await response.json();

    // 轮询任务状态
    while (true) {
      const result = await fetch(`${baseUrl}v1/tasks/${task_id}`, {
        method: "GET",
        headers: {
          ...commonHeaders,
          "X-ModelScope-Task-Type": "image_generation",
        },
      });

      if (!result.ok) {
        throw new Error(
          `检查任务状态失败: ${result.status} ${result.statusText}`
        );
      }

      const data = await result.json();

      if (data.task_status === "SUCCEED") {
        return { imageUrl: data.output_images[0] };
      } else if (data.task_status === "FAILED") {
        throw new Error("图片生成失败");
      }

      // 等待 5 秒后再次轮询
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  },
});
