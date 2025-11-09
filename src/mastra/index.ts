import { Mastra } from "@mastra/core";
import {
  agent,
  courseOutlineAgent,
  DeepResearchAgent,
  GeneralAgent,
  GenerateCourseAgent,
  ChapterVideoAgent,
} from "./agents";
import { testWorkflow } from "./workflows";
import { getStorage, getVectorStore } from "./storage";

let mastra: Mastra | null = null;

export const getMastra = () => {
  if (!mastra) {
    mastra = new Mastra({
      agents: {
        agent,
        courseOutlineAgent,
        GeneralAgent,
        DeepResearchAgent,
        GenerateCourseAgent,
        ChapterVideoAgent,
      },
      workflows: { testWorkflow },
      storage: getStorage(),
      telemetry: {
        enabled: false,
      },
    });
  }
  return mastra;
};
