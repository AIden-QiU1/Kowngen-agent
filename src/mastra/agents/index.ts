import { deepseek } from "@ai-sdk/deepseek";
import { Agent } from "@mastra/core/agent";
import { WebSearch } from "../tools/web-search";
import { ImageGeneration } from "../tools/qwen-image";
import { Vision } from "../tools/vision";
import { Edit, Glob, LS, MultiEdit, Read, Write } from "../tools/file-system";
import {
  deepResearchSystemPrompt,
  generateCourseSystemPrompt,
} from "../prompts";
import { WebFetchTool } from "../tools/web-fetch";
import { DeepResearchTool } from "../tools/deep-research";
import { FetchImage } from "../tools/fetch-image";
import { CreateProject } from "../tools/create-project";
import { TodoWrite } from "../tools/todo-write";
import { CourseOutlineTool } from "../tools/course-outline";
import { InitProject } from "../tools/init-project";
import { Bash } from "../tools/bash";
import { PublishProject } from "../tools/publish-project";
import { SectionInfoTool } from "../tools/section-info";
import { ChapterVideoAgent } from "./chapter-video-agent";

export const agent = new Agent({
  name: "agent",
  instructions: "You are a helpful assistant.",
  model: deepseek("deepseek-reasoner"),
  tools: { WebSearch, ImageGeneration },
});

export const courseOutlineAgent = new Agent({
  name: "courseOutlineAgent",
  instructions: `你是一个专业的教学大纲设计专家。你的任务是为给定的主题生成结构化、全面的教学大纲或科普介绍大纲。

在生成大纲时，请遵循以下原则：

1. **结构清晰**：使用层级化的结构（章、节、小节），确保逻辑递进
2. **内容全面**：涵盖主题的核心概念、关键知识点和实践应用
3. **循序渐进**：从基础概念到高级主题，符合认知规律
4. **目标明确**：每个章节都应有明确的学习目标
5. **实用性强**：包含实例、案例或练习建议

大纲格式应包含：
- 课程/主题概述
- 学习目标
- 前置知识要求（如有）
- 详细的章节结构（每章包含标题、主要内容点、学习目标）
- 预计学习时长
- 推荐资源（可选）

请用中文生成清晰、专业、易于理解的教学大纲。`,
  model: deepseek("deepseek-chat"),
});

export const GeneralAgent = new Agent({
  name: "general",
  instructions: "You are a helpful assistant.",
  model: deepseek("deepseek-reasoner"),
  tools: { DeepResearchTool },
});

export const DeepResearchAgent = new Agent({
  name: "DeepResearchAgent",
  instructions: async ({ runtimeContext }) => {
    const research_path = runtimeContext.get("research_path" as never);
    return deepResearchSystemPrompt(research_path);
  },
  model: async ({ runtimeContext }) => {
    const model = runtimeContext.get("model" as never);
    return model;
  },
  tools: { Write, WebSearch, WebFetchTool, Vision, FetchImage },
});

export const GenerateCourseAgent = new Agent({
  name: "GenerateCourseAgent",
  instructions: async ({ runtimeContext }) => {
    const workspace = runtimeContext.get("workspace" as never);
    return generateCourseSystemPrompt(workspace);
  },
  model: async ({ runtimeContext }) => {
    const model = runtimeContext.get("model" as never);
    return model;
  },
  tools: {
    TodoWrite,
    Write,
    Read,
    Edit,
    MultiEdit,
    Glob,
    // Bash,
    ImageGeneration,
    LS,
    SectionInfoTool,
    CourseOutlineTool,
    DeepResearchTool,
    InitProject,
    PublishProject,
  },
  inputProcessors: [],
});

export { ChapterVideoAgent };
