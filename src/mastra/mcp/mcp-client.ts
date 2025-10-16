import { MCPClient } from "@mastra/mcp";

export const mcpClient = new MCPClient({
  id: "mcp-client",
  servers: {
    bing: {
      command: "npx",
      args: ["-y", "bing-cn-mcp"],
    },
    jina: {
      args: ["-y", "jina-mcp-tools"],
      command: "npx",
      env: {
        JINA_API_KEY: process.env.JINA_API_KEY,
      },
    },
  },
});
