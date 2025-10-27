import { createStep, createWorkflow } from "@mastra/core/workflows";
import z from "zod";
import { getMastra } from "..";
import { getModel } from "@/lib/providers";
import { generateObject, streamObject } from "ai";
import { zodToJsonSchema } from "zod-to-json-schema";
import { Agent } from "@mastra/core/agent";
import { contentGenerateSystemPrompt } from "../prompts";
import { WebSearch } from "../tools/web-search";
import { wikipediaTool } from "../tools/wiki";
import { qwenImageEditTool } from "../tools/qwen-image";
import { mcpClient } from "../mcp/mcp-client";
import { WebFetchTool } from "../tools/web-fetch";

const courseOutlineStep = createStep({
  id: "1",
  description: "生成大纲",
  inputSchema: z.object({
    topic: z.string(),
  }),
  outputSchema: z.string(),
  //   topic: z.string(),
  //   sections: z.array(
  //     z.object({
  //       title: z.string(),
  //       content: z.string(),
  //       goal: z.string(),
  //     })
  //   ),
  // }),
  execute: async (content) => {
    const model = getModel();
    // const mapTtools = await mcpClient.getTools();

    const query = content.inputData.topic;

    const writer = content.writer;
    const res = await fetch(
      process.env.N8N_BASE_URL + "/webhook/gen-course-outline",
      {
        method: "POST",
        body: JSON.stringify({ chatInput: query }),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.N8N_API_KEY}`,
        },
      }
    );
    const data: {
      topic: string;
      sections: { title: string; content: string; goal: string }[];
    } = await res.json();

    const user = `教学主题为：${data.topic}
教学大纲:
${data.sections
  .map(
    (section, index) =>
      `Section ${index + 1}:\n## ${section.title}\n ${
        section.content
      }\n## Goal: ${section.goal}`
  )
  .join("\n---\n")}

---
根据以上信息, 生成一份详细和完整的markdown教学资料
`;
    console.log(user);
    return user;

    // const testAgent = new Agent({
    //   name: "content-generate-agent",
    //   instructions: contentGenerateSystemPrompt,
    //   model: getModel(),
    //   tools: {
    //     WebSearch,

    //     qwenImageEditTool,
    //     WebFetchTool,
    //   },
    // });

    // const stream = await testAgent.stream(
    //   [
    //     {
    //       role: "user",
    //       content: user,
    //     },
    //   ],
    //   {
    //     onStepFinish: ({
    //       text,
    //       toolCalls,
    //       toolResults,
    //       finishReason,
    //       usage,
    //     }) => {
    //       if (toolResults?.length > 0) {
    //         for (const toolResult of toolResults) {
    //           console.log(toolResult.payload.toolName);
    //           console.log(toolResult.payload.args);
    //           console.log(toolResult.payload.result);
    //         }
    //       }
    //       console.log({ text, toolCalls, toolResults, finishReason, usage });
    //     },
    //   }
    // );
    // //const uiStream = stream.toUIMessageStream();

    // const res_text = await stream!.text;
    // console.log(res_text);

    // return res_text;
  },
});

export const testWorkflow = createWorkflow({
  id: "test-workflow",
  inputSchema: z.object({
    topic: z.string(),
  }),
  outputSchema: z.string(),
})
  .then(courseOutlineStep)
  // .map(async (content) => {
  //   content.runtimeContext.set(
  //     "topic" as never,
  //     content.inputData.topic as never
  //   );
  //   return content.inputData.sections;
  // })
  // .then(contentStep)
  .commit();
