import { createTool } from "@mastra/core";
import z from "zod";
import fetch from "node-fetch";
import https from "https";

const httpsAgent = new https.Agent({
  rejectUnauthorized: false,
});

async function isDownloadable(url: string): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  const commonOptions = {
    redirect: "follow" as const,
    agent: httpsAgent,
    signal: controller.signal,
    headers: {
      // Some hosts require a UA to return valid responses
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
      Accept: "image/*,application/octet-stream;q=0.9,*/*;q=0.8",
    },
  };
  try {
    // Prefer HEAD to avoid downloading the body
    let res = await fetch(url, { method: "HEAD", ...commonOptions });
    if (!res.ok || res.status === 405 || res.status === 501) {
      // Servers might not support HEAD; try a light GET
      // Note: we won't consume the body; cancel immediately after headers
      res = await fetch(url, { method: "GET", ...commonOptions });
    }

    const contentType = res.headers.get("content-type") || "";
    const contentLength = res.headers.get("content-length");
    const lengthOk = !contentLength || Number(contentLength) > 0;
    const typeOk = contentType.startsWith("image/") || contentType === "";
    // Try to cancel/destroy body if present to free resources
    type CancellableBody = { cancel?: () => unknown; destroy?: () => unknown };
    const bodyStream: CancellableBody | undefined = (
      res as unknown as {
        body?: CancellableBody;
      }
    ).body;
    if (typeof bodyStream?.cancel === "function") {
      try {
        await bodyStream.cancel();
      } catch {}
    } else if (typeof bodyStream?.destroy === "function") {
      try {
        bodyStream.destroy();
      } catch {}
    }
    return res.ok && lengthOk && typeOk;
  } catch {
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const WebSearch = createTool({
  id: "WebSearch",
  description: `- Allows search the web and use the results to inform responses
- Provides up-to-date information for current events and recent data
- Returns search result information formatted as search result blocks
- Use this tool for accessing information beyond llm model's knowledge cutoff
- Searches are performed automatically within a single API call`,
  inputSchema: z.object({
    query: z.string().min(2).describe("The search query to use"),
    // mode: z.enum(["web", "images"]).describe("Search mode").default("web"),
  }),
  outputSchema: z.object({
    results: z
      .array(
        z.object({
          title: z.string(),
          url: z.string(),
          description: z.string(),
        })
      )
      .optional()
      .describe("List of search results"),
    images: z
      .array(z.object({ url: z.string(), title: z.string() }))
      .optional()
      .describe("List of image URLs"),
  }),
  execute: async (ctx) => {
    const { query = "", mode = "web" } = ctx.context ?? {};
    console.log("WebSearch", query, mode);
    const params = new URLSearchParams({
      q: query,
      count: "10",
    });
    const response = await fetch(
      (process.env.HOST_FORWARD ?? "") +
        `https://api.search.brave.com/res/v1/${mode}/search?${params}`,
      {
        method: "get",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip",
          "x-subscription-token": process.env.BRAVE_SEARCH_API_KEY,
        },
        agent: new https.Agent({
          rejectUnauthorized: false,
        }),
      }
    );
    const body = await response.json();
    console.log("WebSearch response", body);
    if (mode == "images") {
      const candidates = body.results
        .filter((x) => x.type == "image_result")
        .map((x) => ({ url: x.properties.url, title: x.title })) as {
        url: string;
        title: string;
      }[];

      const checked = await Promise.all(
        candidates.map(async (img) =>
          (await isDownloadable(img.url)) ? img : null
        )
      );

      const images = checked.filter(Boolean) as {
        url: string;
        title: string;
      }[];
      return { images };
    } else {
      const results = body.web.results;
      return {
        results: results.map((x) => ({
          title: x.title,
          url: x.url,
          description: x.description,
        })),
      };
    }
  },
});
