import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import { nanoid } from "nanoid";
import path from "path";
import fs from "fs";
import { Bash } from "./bash";

export const InitProject = createTool({
  id: "InitProject",
  description: `初始化项目`,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: async ({ context: {}, runtimeContext, writer }, { abortSignal }) => {
    const workspace = runtimeContext.get("workspace" as never);
    const project_id = runtimeContext.get("project_id" as never);
    const project_name = runtimeContext.get("project_name" as never);
    const web_path = path.join(workspace, "web");
    // fs.mkdirSync(web_path, { recursive: true });

    const template_dir =
      process.env.PROJECTS_TEMPLATE_DIR ??
      path.join(process.cwd(), "templates");
    const tmp_dir = path.join(template_dir, "my-react-app");

    writer.write({
      type: "data-project-copy",
      data: { message: "开始复制模板" },
      transient: true,
    });

    // const heartbeat = setInterval(() => {
    //   writer.write({
    //     type: "data-heartbeat",
    //     data: { datetime: new Date().toISOString() },
    //     transient: true,
    //   });
    // }, 1000 * 30);

    await fs.promises.cp(tmp_dir, web_path, { recursive: true });
    writer.write({
      type: "data-project-copy",
      data: { message: "模板复制完成" },
      transient: true,
    });
    runtimeContext.set("web_path" as never, web_path as never);
    const vite_config = await fs.promises.readFile(
      path.join(web_path, "vite.config.ts"),
      "utf-8"
    );
    const vite_config_content = vite_config.replace(
      'base: "/projects/my-react-app/"',
      `base: "/projects/${project_id}/"`
    );
    await fs.promises.writeFile(
      path.join(web_path, "vite.config.ts"),
      vite_config_content
    );
    await fs.promises.copyFile(
      path.join(workspace, "outlines.json"),
      path.join(web_path, "src", "assets", "outlines.json")
    );

    try {
      writer.write({
        type: "data-project-build",
        data: { message: "开始构建项目" },
        transient: true,
      });

      if (fs.existsSync(path.join(web_path, "node_modules"))) {
        await fs.promises.rmdir(path.join(web_path, "node_modules"), {
          recursive: true,
        });
      }

      const result = await Bash.execute(
        {
          context: {
            command: `pnpm install`,
            directory: web_path,
          },
          runtimeContext,
        },
        { abortSignal }
      );
      writer.write({
        type: "data-project-install-success",
        data: { message: "安装依赖完成" },
        transient: true,
      });

      const result2 = await Bash.execute(
        {
          context: {
            command: `pnpm run build`,
            directory: web_path,
          },
          runtimeContext,
        },
        { abortSignal }
      );
      if (!result2.includes("\nExit Code: 0\n")) {
        return "编译失败:\n" + result2;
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
        type: "data-project-build",
        data: { message: "构建项目完成" },
        transient: true,
      });
      console.error("Build info:", result);
    } catch (err) {
      console.error("Build failed:", err);
    }
    // clearInterval(heartbeat);
    writer.write({
      type: "data-publish-success",
      data: { url: "/projects/" + project_id },
      transient: true,
    });

    return `Project initialized successfully. 
Web path: ${web_path}

<system-reminder>

# Tech Stack
- Vite
- React 
- TypeScript
- TailwindCSS v4 - Utility-first CSS framework
- shadcn/ui - Modern component library
- Radix UI - Accessible component primitives
- Framer Motion - Smooth animations and transitions
- Motion Primitives - Advanced animation components
- Lucide React & Tabler Icons - Beautiful icon libraries
- Recharts - Data visualization components

# Tips
- All generated page components must be in the ${web_path}/src/components/sections directory (eg: ${web_path}/src/components/sections/section-1.tsx).
- To better align with the theme of the course, you may need to optimize or enhance the visual appeal of the page (path: ${web_path}/src/App.tsx).


</system-reminder>`;
  },
});
