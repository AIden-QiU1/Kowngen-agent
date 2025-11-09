import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import { nanoid } from "nanoid";
import path from "path";
import fs from "fs";
import { Bash } from "./bash";
import { getDataSource } from "@/lib/db/data-source";
import { Projects } from "@/lib/db/schema";
import { ImageGeneration } from "./qwen-image";

export const PublishProject = createTool({
  id: "PublishProject",
  description: `发布项目`,
  inputSchema: z.object({
    cover_prompt: z.string().describe("根据主题生成封面提示词"),
  }),
  outputSchema: z.string(),
  execute: async (context, { abortSignal }) => {
    const { runtimeContext, writer } = context;
    const workspace = runtimeContext.get("workspace" as never);
    const project_id = runtimeContext.get("project_id" as never);
    const web_path = runtimeContext.get("web_path" as never);
    const project_name = runtimeContext.get("project_name" as never);
    const result = await Bash.execute(
      {
        context: { command: `pnpm run build`, directory: web_path },
        runtimeContext,
      },
      { abortSignal }
    );

    if (!result.includes("\nExit Code: 0\n")) {
      return "编译失败:\n" + result;
    }

    await fs.promises.rm(path.join(process.env.WEBSITES_PATH, project_id), {
      recursive: true,
      force: true,
    });
    await fs.promises.cp(
      path.join(web_path, "dist"),
      path.join(process.env.WEBSITES_PATH, project_id),
      { recursive: true }
    );

    writer.write({
      type: "data-publish-success",
      data: { url: "/projects/" + project_id },
      transient: true,
    });

    let imageUrl = null;
    try {
      const res = await ImageGeneration.execute(
        {
          context: {
            prompt: context.context.cover_prompt,
            aspect_ratio: "9:16",
          },
          runtimeContext,
        },
        { abortSignal }
      );
      imageUrl = res.imageUrl;
    } catch {}

    try {
      const db = await getDataSource();
      const projects = db.getRepository(Projects);
      const project = new Projects();
      project.id = project_id;
      project.name = project_name;
      project.path = web_path;
      project.cover = imageUrl;
      project.model = runtimeContext.get("model" as never);

      await projects.save(project);

      // 通知前端清除localStorage中的生成状态
      // writer 可能在某些场景下（如 SSR）为 undefined，需要检查
      if (writer) {
        writer.write({
          type: "data-generation-complete",
          data: {
            projectId: project_id,
          },
          transient: true,
        });
      }
    } catch (err) {
      console.error(err);
    }

    return `成功`;
  },
});
