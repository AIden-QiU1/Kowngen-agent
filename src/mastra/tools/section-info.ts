import { getModel } from "@/lib/providers";
import { Agent } from "@mastra/core/agent";
import { createTool } from "@mastra/core/tools";
import z from "zod";
import { ToolCallOptions } from "ai";
import path from "path";
import fs from "fs";
import { Bash } from "./bash";
import { getMastra } from "../index";

export const SectionInfoTool = createTool({
  id: "SectionInfo",
  description: `当生成section时, 必须需要使用该工具来获取当前section的详细信息和当前进度, 当所有section生成完毕才使用Publish工具来完成发布.
完成每个section生成后也需要使用该工具来获取下一个section的信息

- 调用该工具时会检查是否存在代码错误,如果没有错误则会返回下一章节的信息
`,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: async (
    { context, runtimeContext, writer },
    { abortSignal }: ToolCallOptions
  ) => {
    const outlines = runtimeContext.get("outlines" as never);
    const web_path = runtimeContext.get("web_path" as never);
    const project_id = runtimeContext.get("project_id" as never);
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

    let current_section_index = runtimeContext.get(
      "current_section_index" as never
    );

    if (current_section_index === undefined) {
      current_section_index = outlines.findIndex((x) => x.status == "pending");
    } else {
      current_section_index = current_section_index + 1;
    }
    runtimeContext.set(
      "current_section_index" as never,
      current_section_index as never
    );

    if (current_section_index === outlines.length && outlines.length > 0) {
      return "所有章节已经生成完毕, 可执行Publish工具来完成发布";
    }

    // 检查 current_section_index 是否有效
    if (current_section_index < 0 || current_section_index >= outlines.length) {
      return "没有找到待处理的章节或索引越界";
    }

    const nextSection = outlines[current_section_index];

    // 检查 nextSection 是否存在
    if (!nextSection) {
      return "无法获取章节信息，章节数据不完整";
    }

    // 辅助函数：判断是否需要生成视频
    function shouldGenerateChapterVideo(section) {
      // course模式的章节都生成视频
      if (section.mode === "course") {
        return true;
      }
      return false;
    }

    // 辅助函数：提取关键知识点
    function extractKeyPoints(description) {
      return description
        .split(/[，。！？]/)
        .filter(s => s.trim().length > 5)
        .slice(0, 3);
    }
    const { id, title, description, goal, mode, references } = nextSection;
    let lastSection;
    if (current_section_index > 0) {
      lastSection = outlines[current_section_index - 1];
    }

    if (lastSection) {
      outlines[current_section_index - 1].status = "completed";
    }

    runtimeContext.set("outlines" as never, outlines as never);

    // 检查是否需要为当前章节生成视频
    if (mode === "course" && shouldGenerateChapterVideo(nextSection)) {
      let videoGenerationSuccess = false;

      try {
        console.log(`[视频生成] 🎬 开始生成章节 "${title}" 的视频`);
        console.log(`[视频生成] 📝 章节${current_section_index + 1}/${outlines.length}`);

        // 获取ChapterVideoAgent
        const mastra = getMastra();
        const chapterVideoAgent = mastra.getAgent("ChapterVideoAgent");
        console.log(`[视频生成] 🤖 已获取ChapterVideoAgent`);

        // 提取关键知识点
        const keyPoints = extractKeyPoints(description);
        console.log(`[视频生成] 🔑 提取关键知识点: ${keyPoints.join(', ')}`);

        // 生成无缝拼接的完整视频
        const prompt = `请为以下章节生成教学视频：

章节标题：${title}
章节描述：${description}
教学目标：${goal}
学习模式：${mode}
关键知识点：${keyPoints.join(', ')}

请使用ChapterVideosTool生成4个视频片段并拼接成完整视频，然后使用SmartVideoEmbedTool生成视频组件代码。`;

        console.log(`[视频生成] 📤 发送视频生成请求`);
        const response = await chapterVideoAgent.generate(prompt);
        console.log(`[视频生成] 📥 收到Agent响应，长度: ${response.text?.length || 0} 字符`);

        // 解析Agent响应
        let videoResult = { videoUrl: '', thumbnail: '', duration: 0 };
        let videoSectionCode = '';

        if (response.text) {
          try {
            const parsed = JSON.parse(response.text);
            videoResult = parsed.videoResult || videoResult;
            videoSectionCode = parsed.videoSectionCode || '';
            videoGenerationSuccess = !!(videoResult.videoUrl && videoSectionCode);
            console.log(`[视频生成] ✅ JSON解析成功`);
            console.log(`[视频生成] 📹 视频URL: ${videoResult.videoUrl}`);
            console.log(`[视频生成] 🖼️ 缩略图: ${videoResult.thumbnail || '无'}`);
            console.log(`[视频生成] ⏱️ 时长: ${videoResult.duration}秒`);
            console.log(`[视频生成] 💻 组件代码长度: ${videoSectionCode.length}字符`);
          } catch (e) {
            console.log(`[视频生成] ⚠️ JSON解析失败，尝试文本提取`);
            const urlMatch = response.text.match(/https?:\/\/[^\s"']+/);
            if (urlMatch) {
              videoResult.videoUrl = urlMatch[0];
              videoGenerationSuccess = true;
              console.log(`[视频生成] 📹 文本提取到视频URL: ${videoResult.videoUrl}`);
            }
          }
        }

        if (videoGenerationSuccess && videoSectionCode) {
          // 保存视频章节组件
          const componentPath = path.join(web_path, `src/components/sections/section-${current_section_index}-video.tsx`);
          await fs.promises.writeFile(componentPath, videoSectionCode);

          // 将视频信息添加到章节references
          nextSection.references = [
            ...(references || []),
            videoResult.videoUrl
          ];

          console.log(`[视频生成] ✅ 视频生成完成`);
          console.log(`[视频生成] 💾 组件保存路径: ${componentPath}`);
          console.log(`[视频生成] 🔗 已添加到章节references`);
        } else {
          console.warn(`[视频生成] ❌ 未能生成有效视频内容`);
          console.warn(`[视频生成] 📊 状态: videoUrl=${!!videoResult.videoUrl}, videoSectionCode=${!!videoSectionCode}`);
        }

      } catch (error) {
        console.error(`[视频生成] ❌ 视频生成失败:`, error.message);
        console.error(`[视频生成] 📍 错误位置: section-info.ts:107`);
      }
    }

    return `现在生成的课程章节为: ${title}
${description}
教学的目的是: ${goal}
模式: ${mode}
进度: ${current_section_index + 1} / ${outlines.length}
${
  references && references?.length > 0
    ? `可参考资料: \n${references.map((x) => `- ${x}`).join("\n")}`
    : ""
}

根据以上信息创建一个section组件, 组件路径为: ${web_path}/src/components/sections/section-${
      current_section_index + 1
    }.tsx
你需要设计一个丰富的交互小测或课程, 你可以使用很多丰富的组件库, 并且该项目已经安装好
- Three.js @react-three/fiber
- matter-js 结合 Canvas 或 SVG 来渲染物理世界
- recharts 数据可视化
如果不够可以使用npm install安装
为了丰富课程你可以使用 qwen-image-generation 工具来生成图片

你应该设计一个高级和有趣的交互组件
- 化学: 思考创建一些试验的交互, 粒子的微观交互
- 物理: 使用物理引擎模拟试验, 行星的模拟观测, 光的折射, 电路模拟
- 数学: 正方体的展示, 二维函数的展示, 几何图形的展示
- 计算机: 展示逻辑图, 代码的展示, 数据结构的展示
- 历史: 展示历史事件的交互, 历史人物的交互
- 生物: 细胞的组成展示


以下是一个最原始的Section的例子,注意并非一定需要使用form组件来提交答案, 可以是一个试验的模拟, 选择体, 多选体, 逻辑图, 拖放答案, 连线, 交互试验等等有趣的交互
你应该为此章节先生成一个教学文件(section-1.md), 让学生先了解, 然后在交互或答题.
section-1-why.md 是用于题目的解析
你可以根据可参考资料中的连接在以上md文件中嵌入图片

<example>
\`\`\`tsx
import type { SectionProps } from "./types";
import { useSection } from "../../hooks/use-section";
import { useState, type FormEvent } from "react";
import { Button } from "../ui/button";
import { Streamdown } from "streamdown";
import section_doc from "./section-1.md?raw";
import section_why from "./section-1-why.md?raw";

export default function Section1(props: SectionProps) {
  const { next, why } = useSection();
  const [isAnswerCorrect, setIsAnswerCorrect] = useState(false);
  const onNext = () => {
    next();
  };
  const onCheck = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const answer = formData.get("answer") as string;
    if (answer === "正确答案") {
      setIsAnswerCorrect(true);
    } else {
      setIsAnswerCorrect(false);
    }
  };
  const onWhy = () => {
    why(section_why);
  };
  return (
    <div>
      <Streamdown
        className={"size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
        {section_doc}
      </Streamdown>
      <form onSubmit={onCheck}>
        <input type="text" name="answer" />
        <Button type="submit">Check</Button>
        <Button variant="outline" type="button" onClick={onWhy}>
          Why
        </Button>
      </form>

      <Button type="button" disabled={!isAnswerCorrect} onClick={onNext}>
        Next
      </Button>
    </div>
  );
}
\`\`\`
其中:
- why函数是用来解析当前题目的原因(只在quiz和test模式中使用)
- next函数是用来跳转到下一个章节(在course模式中使用,并且quiz和test模式中回答完正确答案才可以点击)
</example>


重要: 在生成下一章节时必须再次使用SectionInfo工具来获取下一章节的信息和当前进度
      `;
  },
});
