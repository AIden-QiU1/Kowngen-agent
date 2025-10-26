import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import fs from "fs";
export const Vision = createTool({
  id: "Vision",
  description:
    "Analyze an image using advanced AI vision models with comprehensive understanding capabilities. Supports both local files and remote URL",
  inputSchema: z.object({
    prompt: z
      .string()
      .describe(
        "The prompt you provide must clearly describe what to analyze, extract, or understand from the image."
      ),
    image_source: z
      .string()
      .describe(
        "Local file path or remote URL to the image (supports PNG, JPG, JPEG)"
      ),
  }),
  outputSchema: z.string(),
  execute: async ({ context: { prompt, image_source }, runtimeContext }) => {
    if (fs.existsSync(image_source) && fs.statSync(image_source).isFile()) {
      const image = fs.readFileSync(image_source);
      // const base64 = Buffer.from(image).toString("base64");
      const agent = new Agent({
        name: "agent",
        instructions: "You are a helpful assistant.",
        model: "modelscope/Qwen/Qwen3-VL-235B-A22B-Instruct",
      });
      const result = await agent.generate([
        {
          role: "user",
          content: [
            {
              type: "image",
              image: image,
              // mimeType: "image/jpeg",
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ]);

      return result.text;
    } else {
      const response = await fetch(image_source, {
        method: "GET",
        headers: {
          "Content-Type": "image/jpeg",
        },
      });
      const image = await response.blob();
      const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
      const agent = new Agent({
        name: "agent",
        instructions: "You are a helpful assistant.",
        model: "modelscope/Qwen/Qwen3-VL-235B-A22B-Instruct",
      });
      const result = await agent.generate([
        {
          role: "user",
          content: [
            {
              type: "image",
              image: image_source,
              mimeType: "image/jpeg",
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ]);

      return result.text;
    }
  },
});
