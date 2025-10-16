import { getMastra } from "@/mastra";
import { MastraLanguageModel } from "@mastra/core";
import { convertToModelMessages, UIMessage } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createDeepSeek } from "@ai-sdk/deepseek";
export async function POST(req: Request) {
  const {
    message,
    model,
    webSearch,
    threadId,
  }: {
    message: UIMessage[];
    model: string;
    webSearch: boolean;
    threadId: string;
  } = await req.json();

  const agent = getMastra().getAgentById("agent");
  const openai = createOpenAI({
    baseURL: process.env.MODEL_SCOPE_BASE_URL,
    apiKey: process.env.MODEL_SCOPE_API_KEY,
  });
  const chatModel = openai.chat(model);
  agent.model = chatModel;
  //   const auth = getAuth(req as NextRequest);
  //   const { userId } = auth;
  //   const result = await (
  //     await agent.getMemory()
  //   )?.query({
  //     threadId: threadId,
  //   });

  const messages = convertToModelMessages(message);
  const stream = await agent.stream(messages, {
    format: "aisdk",
    // memory: {
    //   thread: threadId, // Use actual user/session ID
    //   resource: userId!,
    // },
    abortSignal: req.signal,
    onAbort: ({ steps }) => {
      // Handle cleanup when stream is aborted
      console.log("Stream aborted after", steps.length, "steps");
      // Persist partial results to database
    },
    onFinish: ({ steps, usage }) => {
      console.log("Stream finished after", steps.length, "steps");
      console.log("stream usage:", usage);
      // Persist final results to database
    },
    onStepFinish: (event) => {
      console.log("Step finished after", event);
    },
    onError: (error) => {
      console.log("Stream error:", error);
    },
    onChunk: (chunk) => {
      console.log("Stream chunk:", chunk);
    },
  });

  const result = stream.toUIMessageStreamResponse({
    sendSources: true,
    sendReasoning: true,
    onFinish: ({ messages, responseMessage }) => {},
    onError: (error) => {
      console.log("Stream error:", error);
      return "error";
    },
  });
  return result;
}
