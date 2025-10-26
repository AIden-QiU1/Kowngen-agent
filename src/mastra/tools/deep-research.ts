import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import { DeepResearchAgent } from "../agents";
import { ToolCallOptions } from "ai";

export const DeepResearchTool = createTool({
  id: "DeepResearch",
  description: `搜索并研究给出的问题,最终输出一个markdown格式的研究结果`,
  inputSchema: z.object({
    question: z.string(),
  }),
  outputSchema: z.string(),
  execute: async (
    { context: { question }, runtimeContext, writer },
    { abortSignal }: ToolCallOptions
  ) => {
    const result = await DeepResearchAgent.stream(
      [
        {
          role: "user",
          content:
            'I need to research the following question: "' + question + '"',
        },
      ],
      {
        abortSignal,
        maxSteps: 50,
        runtimeContext,
        format: "aisdk",
      }
    );
    const text = await result.text;
    // await result.toUIMessageStream().pipeTo(writer);

    return text;
  },
});
