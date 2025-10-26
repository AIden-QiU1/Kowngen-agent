import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import fs from "fs";
import { qwenImageEditTool } from "./qwen-image";

export const FetchImage = createTool({
  id: "FetchImage",
  description: `将网络图片下载到本地,并可选使用ai模型重绘图片,根据图片情况使用重绘功能,你可以先使用Vision来分析图片内容

Usage:
- 不应该对数据,表格,报表,文字类使用重绘功能
- 如一些生物或动植物等可以使用手绘风格重绘该图片
- 风景类图片也可以使用一种风格重绘
- 看需要使用洁净或纯色的背景
  `,
  inputSchema: z.object({
    image_url: z.string(),
    redraw_prompt: z
      .string()
      .optional()
      .describe("Optional: use ai model redraw the image"),
    save_path: z.string().describe("Save the image to the path"),
  }),
  outputSchema: z.string(),
  execute: async ({
    context: { image_url, redraw_prompt, save_path },
    runtimeContext,
  }) => {
    let url = image_url;
    if (redraw_prompt) {
      const { imageUrl } = await qwenImageEditTool.execute({
        context: { prompt: redraw_prompt, image_url: image_url },
        runtimeContext,
      });
      url = imageUrl;
    }

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "image/jpeg",
      },
    });
    const image = await response.blob();

    await fs.promises.writeFile(
      save_path,
      Buffer.from(await image.arrayBuffer())
    );

    return `Image saved to ${save_path}`;
  },
});
