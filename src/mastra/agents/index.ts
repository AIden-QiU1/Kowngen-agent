import { deepseek } from "@ai-sdk/deepseek";
import { Agent } from "@mastra/core/agent";

export const agent = new Agent({
  name: "agent",
  instructions: "You are a helpful assistant.",
  model: deepseek("deepseek-reasoner"),
  tools: {},
});
