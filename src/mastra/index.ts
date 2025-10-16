import { Mastra } from "@mastra/core";
import { agent } from "./agents";

let mastra: Mastra | null = null;

export const getMastra = () => {
  if (!mastra) {
    mastra = new Mastra({
      agents: { agent },
      // storage: getStorage(),
      telemetry: {
        enabled: false,
      },
    });
  }
  return mastra;
};
