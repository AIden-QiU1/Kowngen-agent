import { getMastra } from "@/mastra";
import { MastraLanguageModel } from "@mastra/core";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  UIMessage,
} from "ai";
import { createOpenAI, openai } from "@ai-sdk/openai";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { NextResponse } from "next/server";
import { Agent } from "@mastra/core/agent";
import { contentGenerateSystemPrompt } from "@/mastra/prompts";
import { getModel } from "@/lib/providers";
import { qwenImageEditTool } from "@/mastra/tools/qwen-image";
import { WebFetchTool } from "@/mastra/tools/web-fetch";
import { courseOutlineAgent } from "@/mastra/agents";
import { MessageLengthLimiter } from "@/mastra/processors/compress-processor";
import { RuntimeContext } from "@mastra/core/runtime-context";
import { CreateProject } from "@/mastra/tools/create-project";
import { InitProject } from "@/mastra/tools/init-project";

/**
 * Validate ModelScope API response and provide better error messages
 */
function handleModelScopeError(error: any): string {
  if (error?.name === "AI_TypeValidationError") {
    const errorValue = error?.value;
    
    // Check if choices is null - typically means API quota exceeded or model unavailable
    if (errorValue?.choices === null) {
      return `模型 ${errorValue?.model || "未知"} 返回空响应。可能原因：
1. API配额已用尽
2. 模型暂时不可用
3. 请求参数不正确

建议：
- 检查 ModelScope API 配额
- 尝试使用其他模型
- 稍后重试`;
    }
  }
  
  return error?.message || "Unknown error";
}
export async function POST(req: Request) {
  const {
    agentId,
    message,
    model,
    webSearch,
    threadId,
  }: {
    agentId?: string;
    message: UIMessage[];
    model: string;
    webSearch: boolean;
    threadId: string;
  } = await req.json();
  const apiKey = req.headers.get("API_KEY");
  const provider = req.headers.get("PROVIDER");
  const agent = getMastra().getAgentById("GenerateCourseAgent");

  // const workflow = getMastra().getWorkflowById("test-workflow");
  // const openai = createOpenAI({
  //   baseURL: process.env.MODELSCOPE_BASE_URL,
  //   apiKey: process.env.MODELSCOPE_API_KEY,
  // });

  // const run = await workflow.createRunAsync();
  // const stream2 = await run.streamVNext({
  //   inputData: {
  //     topic: message[message.length - 1].parts.find((x) => x.type == "text")
  //       ?.text,
  //   },
  // });

  // // for await (const chunk of stream2) {
  // //   console.log(chunk);
  // // }
  // req.signal?.addEventListener("abort", () => {
  //   console.log("abort");
  // });

  // const result2 = await await stream2.result;
  // const user = result2.result as unknown as string;
  // const testAgent = new Agent({
  //   name: "content-generate-agent",
  //   instructions: contentGenerateSystemPrompt,
  //   model: model,
  //   tools: {
  //     braveSearchTool,
  //     qwenImageTool,
  //     qwenImageEditTool,
  //     WebFetchTool,
  //   },
  //   inputProcessors: [new MessageLengthLimiter(10000)],
  // });

  // const stream3 = await testAgent.stream(
  //   [
  //     {
  //       role: "user",
  //       content: user,
  //     },
  //   ],
  //   {
  //     maxSteps: 50,
  //     format: "aisdk",
  //     abortSignal: req.signal,
  //     onStepFinish: (event) => {
  //       console.log("Step finished after", event);
  //     },
  //     onError: (error) => {
  //       console.error(error);
  //     },
  //   }
  // );
  // const result3 = stream3.toUIMessageStreamResponse({
  //   sendSources: true,
  //   sendReasoning: true,
  //   onFinish: ({ messages, responseMessage }) => {},
  //   onError: (error) => {
  //     console.log("Stream error:", error);
  //     return "error";
  //   },
  // });
  // return result3;

  // return NextResponse.json(result2);

  // const chatModel = openai.chat(model);
  agent.model = model;
  if (provider && apiKey) {
    if (provider === "modelscope") {
      agent.model = {
        url: "https://api-inference.modelscope.cn/v1",
        id: model as `${string}/${string}`,
        apiKey: apiKey,
      };
    } else if (provider === "zhipuai") {
      agent.model = {
        url: "https://open.bigmodel.cn/api/paas/v4",
        id: model as `${string}/${string}`,
        apiKey: apiKey,
      };
    }
  } else {
    // Fallback: Use environment variables if no provider/apiKey in headers
    console.warn("No provider/apiKey in request headers, using environment variables");
  }

  if (model.toLowerCase().startsWith("wanqing/")) {
    agent.model = createOpenAI({
      apiKey: process.env.WQ_API_KEY,
      baseURL: "https://wanqing.streamlakeapi.com/api/gateway/v1/endpoints",
    }).chat(process.env.WQ_MODEL_ID);
  }
  //   const auth = getAuth(req as NextRequest);
  //   const { userId } = auth;
  //   const result = await (
  //     await agent.getMemory()
  //   )?.query({
  //     threadId: threadId,
  //   });
  const runtimeContext = new RuntimeContext();
  runtimeContext.set("model" as never, model as never);

  const projectResult = await CreateProject.execute({
    context: { project_name: "Course Outline" },
    runtimeContext,
  });

  let todos = [];
  if (webSearch) {
    todos = [
      {
        content: "Use DeepResearchTool to research about the course",
        status: "pending",
        id: "1",
      },
      { content: "Generate course outline", status: "pending", id: "2" },
      {
        content: "Use InitProject Tool to Init project",
        status: "pending",
        id: "3",
      },
      {
        content: "Generate web to course content",
        status: "pending",
        id: "4",
      },
      {
        content:
          "Improve visual effects and beautify the web page(App.tsx), don't use dark background",
        status: "pending",
        id: "5",
      },
      {
        content: "Use PublishProject Tool to publish the web",
        status: "pending",
        id: "6",
      },
    ];
  } else {
    todos = [
      { content: "Generate course outline", status: "pending", id: "1" },
      {
        content: "Use InitProject Tool to Init project",
        status: "pending",
        id: "2",
      },
      {
        content: "Generate web to course content",
        status: "pending",
        id: "3",
      },
      {
        content:
          "Improve visual effects and beautify the web page(App.tsx), don't use dark background",
        status: "pending",
        id: "4",
      },
      {
        content: "Use PublishProject Tool to publish the web",
        status: "pending",
        id: "5",
      },
    ];
  }
  message[0].parts.push({
    type: "text",
    text: `<system-reminder>
Your todo list has changed. DO NOT mention this explicitly to the user. Here are the latest contents of your todo list:

${JSON.stringify(todos)}. Continue on with the tasks at hand if applicable.
</system-reminder>`,
  });
  const messages = convertToModelMessages(message);

  const stream = await agent.stream(messages, {
    format: "aisdk",
    runtimeContext: runtimeContext,
    maxSteps: 60,
    // memory: {
    //   thread: threadId, // Use actual user/session ID
    //   resource: userId!,
    // },
    abortSignal: req.signal,
    onAbort: ({ steps }) => {
      // Handle cleanup when stream is aborted
      console.log(`Stream aborted after ${steps.length} steps - This is normal if client disconnected`);
      clearInterval(heartbeat);
      // Persist partial results to database
    },
    onFinish: ({ steps, usage }) => {
      console.log("Stream finished after", steps.length, "steps");
      console.log("stream usage:", usage);
      // Persist final results to database
    },
    onStepFinish: (event) => {
      const { usage } = event;

      const history = (runtimeContext.get("usage" as never) as {
        // inputTokens: number;
        // outputTokens: number;
        totalTokens: number;
      }) ?? { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
      // history.inputTokens += usage?.inputTokens ?? 0;
      // history.outputTokens += usage?.outputTokens ?? 0;
      history.totalTokens += usage?.totalTokens ?? 0;
      runtimeContext.set("usage" as never, history as never);
      const usage_rate = (usage?.totalTokens / (128 * 1000)) * 100;
      console.log("usage rate: " + usage_rate.toFixed(2) + "%");

      //console.log("Step finished after", event);
    },
    onError: ({ error }) => {
      console.error("Error in agent stream", { error });
      // Log the full error details
      if (typeof error === 'object' && error !== null) {
        if ('cause' in error) {
          console.error("Error cause:", JSON.stringify((error as any).cause));
        }
        if ('value' in error) {
          console.error("Error value:", JSON.stringify((error as any).value));
        }
      }
    },
    onChunk: (chunk: any) => {
      // console.log("Stream chunk:", chunk);
    },
    prepareStep: (options: any) => {
      console.log("Prepare step:", options);
      options.messages;
      return options;
    },
  });

  let heartbeat: NodeJS.Timeout;
  const stream_2 = await createUIMessageStream({
    execute: async (options: any) => {
      const { writer } = options;
      heartbeat = setInterval(() => {
        writer.write({
          type: "data-heartbeat",
          data: { datetime: new Date().toISOString() },
          transient: true,
        });
      }, 1000 * 30);

      writer.merge(stream.toUIMessageStream());
    },
    onFinish: () => {
      clearInterval(heartbeat);
    },
    onError: (error: Error | undefined) => {
      console.error("Stream error:", error);
      clearInterval(heartbeat);
      
      // Use the error handler function
      const errorMessage = handleModelScopeError(error);
      return errorMessage;
    },
  });

  return createUIMessageStreamResponse({ stream: stream_2 });

  // const result = stream.toUIMessageStreamResponse({
  //   sendSources: true,
  //   sendReasoning: true,
  //   onFinish: ({ messages, responseMessage }) => {},
  //   onError: (error: Error | undefined) => {
  //     console.log("Stream error:", error);
  //     return error?.message ?? "Unknown error";
  //   },
  // });
  // return result;
}
