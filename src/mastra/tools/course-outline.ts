import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import { ToolCallOptions } from "ai";
import path from "path";
import fs from "fs";
import { nanoid } from "nanoid";

export const CourseOutlineTool = createTool({
  id: "CourseOutline",
  description: `Use this tool to create course outline.
Usage:
- 为了达到教学目的必须循序渐进
- course最好和quiz交替出现, 不要连续出现多个course, 以便于学习的检测
- 最后1个章节一定是测试题(quiz)
- 最多创建5个章节
`,
  inputSchema: z.object({
    name: z.string().describe("The course name"),
    outlines: z
      .array(
        z.object({
          title: z.string(),
          description: z.string(),
          goal: z.string(),
          mode: z.enum(["course", "quiz"]),
          references: z
            .array(z.string())
            .optional()
            .describe(
              "Optional: The reference assets of the section (must be url or local absolute path), can be images, markdown files, videos"
            ),
        })
      )
      .min(1)
      .max(5),
  }),
  outputSchema: z.string(),
  execute: async (
    { context, runtimeContext, writer },
    { abortSignal }: ToolCallOptions
  ) => {
    const workspace = runtimeContext.get("workspace");
    let outlinesPath;
    if (workspace) {
      outlinesPath = path.join(workspace, "outlines.json");
    } else {
      throw new Error("must use in chat workspace");
    }

    runtimeContext.set("project_name" as never, context.name as never);
    const outlines = context.outlines.map((x) => {
      return {
        ...x,
        id: nanoid(),
        status: "pending",
      };
    });
    runtimeContext.set("outlines" as never, outlines as never);

    fs.mkdirSync(path.dirname(outlinesPath), { recursive: true });

    await fs.promises.writeFile(outlinesPath, JSON.stringify(context, null, 2));
    return "Successfully generated course outline save to: " + outlinesPath;
  },
});
