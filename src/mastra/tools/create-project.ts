import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import { nanoid } from "nanoid";
import path from "path";
import fs from "fs";

export const CreateProject = createTool({
  id: "CreateProject",
  description: ``,
  inputSchema: z.object({
    project_name: z.string(),
  }),
  outputSchema: z.string(),
  execute: async (context) => {
    const { context: { project_name }, runtimeContext, writer } = context;

    runtimeContext.set("project_name" as never, project_name as never);
    const project_id = nanoid(10);
    runtimeContext.set("project_id" as never, project_id as never);
    let project_path = path.join(process.env.PROJECTS_PATH, project_id);
    project_path = path.resolve(process.cwd(), project_path);

    runtimeContext.set("workspace" as never, project_path as never);
    fs.mkdirSync(project_path, { recursive: true });
    const research_path = path.join(project_path, "research");
    fs.mkdirSync(research_path, { recursive: true });
    runtimeContext.set("research_path" as never, research_path as never);

    // 通知前端保存生成状态到localStorage
    // writer 可能在某些场景下（如 SSR）为 undefined，需要检查
    if (writer) {
      writer.write({
        type: "data-generation-start",
        data: {
          projectId: project_id,
          projectName: project_name,
          startTime: Date.now()
        },
        transient: true,
      });
    }

    return `Project created successfully. \nProject id: ${project_id} \nProject name: ${project_name}\nWorkspace: ${project_path}`;
  },
});
