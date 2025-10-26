import { createTool } from "@mastra/core";
import z from "zod";
import wiki from "wikipedia";

export const wikipediaTool = createTool({
  id: "wikipedia",
  description:
    "查询 Wikipedia 并返回指定条目的简介信息（支持指定语言，默认 zh）",
  inputSchema: z.object({
    query: z.string().describe("查询关键词或条目名称"),
    lang: z
      .string()
      .optional()
      .describe("Wikipedia 语言代码，例如 zh、en，默认 zh"),
  }),
  outputSchema: z.object({
    title: z.string().describe("条目标题"),
    extract: z.string().describe("条目简介（摘要）"),
    url: z.string().describe("条目网页 URL"),
  }),
  execute: async ({ context: { query, lang }, runtimeContext }) => {
    const language = (lang ?? "zh").toLowerCase();
    wiki.setLang(language);

    // 先搜索，若有结果则使用第一个结果的标题，否则直接按查询词取页面
    const searchResult = await wiki.search(query, {});
    const firstTitle =
      (searchResult as unknown as { results?: { title?: string }[] })
        ?.results?.[0]?.title || query;

    const page = await wiki.page(firstTitle);
    const summary = await page.summary();

    const extractedUrl =
      (
        summary as unknown as {
          content_urls?: {
            desktop?: { page?: string };
            mobile?: { page?: string };
          };
        }
      )?.content_urls?.desktop?.page ||
      (
        summary as unknown as {
          content_urls?: { mobile?: { page?: string } };
        }
      )?.content_urls?.mobile?.page ||
      `https://${language}.wikipedia.org/wiki/${encodeURIComponent(
        firstTitle.replace(/\s+/g, "_")
      )}`;

    const extractedTitle =
      (summary as unknown as { title?: string })?.title || firstTitle;
    const extractText =
      (summary as unknown as { extract?: string })?.extract || "";

    return {
      title: extractedTitle,
      extract: extractText,
      url: extractedUrl,
    };
  },
});
