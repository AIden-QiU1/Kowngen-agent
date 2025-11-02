import { createOpenAI } from "@ai-sdk/openai";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { LanguageModel } from "ai";
//import { db } from "@/lib/db";
import { eq, gte, lte, and } from "drizzle-orm";
import { globalState } from "../global";
import { GoogleGenAI } from "@google/genai";
import { OpenAI } from "openai";

export function getModel(): LanguageModel {
  const openai = createOpenAI({
    baseURL: process.env.MODELSCOPE_BASE_URL,
    apiKey: process.env.MODELSCOPE_API_KEY,
  });

  const deepseek = createDeepSeek({
    apiKey: process.env.DEEPSEEK_API_KEY,
  });
  const chatModel = deepseek("deepseek-reasoner");
  //const run = await workflow.createRunAsync();
  //const stream = await run.streamVNext({ inputData: { message: "asd" } });
  //const chatModel = openai.chat("deepseek-ai/DeepSeek-V3.2-Exp");
  // const chatModel = openai.chat("Qwen/Qwen3-Next-80B-A3B-Instruct");

  //const chatModel = openai.chat("ZhipuAI/GLM-4.6");

  if (!chatModel) {
    throw new Error("No model found");
  }

  return chatModel as LanguageModel;
}

interface Provider {
  id: string;
  name: string;
  icon?: string;
  models?: { id: string; name: string }[];
}

export async function getProviders(): Promise<Provider[]> {
  const provides: Provider[] = [];

  if (process.env.ZHIPU_API_KEY) {
    provides.push({
      id: "zhipuai",
      name: "ZhipuAI",
      models: [
        {
          id: "glm-4.6",
          name: "GLM-4.6",
        },
      ],
    });
  }
  if (process.env.MODELSCOPE_API_KEY) {
    let models = [];
    if (globalState.cache.has("modelscope-models")) {
      models = globalState.cache.get("modelscope-models") as {
        id: string;
        name: string;
      }[];
    } else {
      const openai = new OpenAI({
        apiKey: process.env.MODELSCOPE_API_KEY,
        baseURL: process.env.MODELSCOPE_BASE_URL,
      });
      const list = await openai.models.list();
      const items = (list?.data ?? []).map((x) => {
        return {
          id: x.id,
          name: x.id,
        };
      });
      models = items.sort((a, b) => a.name.localeCompare(b.name));
      globalState.cache.set("modelscope-models", models);
    }
    provides.push({
      id: "modelscope",
      name: "ModelScope",
      models,
    });
  }
  if (process.env.DEEPSEEK_API_KEY) {
    let models = [];
    if (globalState.cache.has("deepseek-models")) {
      models = globalState.cache.get("deepseek-models") as {
        id: string;
        name: string;
      }[];
    } else {
      const response = await fetch("https://api.deepseek.com/models", {
        headers: {
          Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
        },
      });
      const { data } = await response.json();
      models = data.map((model) => {
        return { id: model.id, name: model.id };
      });
      globalState.cache.set("deepseek-models", models);
    }
    provides.push({
      id: "deepseek",
      name: "DeepSeek",
      models,
    });
  }

  if (process.env.OPENAI_API_KEY) {
    let models = [];
    if (globalState.cache.has("openai-models")) {
      models = globalState.cache.get("openai-models") as {
        id: string;
        name: string;
      }[];
    } else {
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
      const list = await openai.models.list();
      const items = (list?.data ?? []).map((x) => {
        return {
          id: x.id,
          name: x.id,
        };
      });
      models = items.sort((a, b) => a.name.localeCompare(b.name));
      globalState.cache.set("openai-models", models);
    }
    provides.push({
      id: "openai",
      name: "OpenAI",
      models,
    });
  }
  if (process.env.ANTHROPIC_API_KEY) {
    provides.push({
      id: "anthropic",
      name: "Anthropic",
    });
  }

  if (process.env.WQ_API_KEY && process.env.WQ_MODEL_ID) {
    provides.push({
      id: "wanqing",
      name: "WANQING",
      models: [
        {
          id: "KAT-Coder-Pro-V1",
          name: "KAT-Coder-Pro-V1",
        },
      ],
    });
  }
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    let models = [];
    if (globalState.cache.has("google-models")) {
      models = globalState.cache.get("google-models") as {
        id: string;
        name: string;
      }[];
    } else {
      const ai = new GoogleGenAI({
        apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
      });
      const res = await ai.models.list({
        config: {
          pageSize: 100,
        },
      });
      models = res.page
        .filter((x) => x.supportedActions.includes("generateContent"))
        .map((x) => {
          const id = x.name.split("/")[1];
          return {
            id: id,
            name: x.displayName,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      globalState.cache.set("google-models", models);
    }
    provides.push({
      id: "google",
      name: "Google",
      models,
    });
  }
  // const data = await db.select().from(providers);
  // for (const item of data) {
  //   provides.push({
  //     id: item.id,
  //     name: item.name,
  //   });
  // }
  return provides;
}

// export async function getAvailableModels(): Promise<
//   { id: string; name: string }[]
// > {
//   const data = await db
//     .select()
//     .from(providers)
//     .where(eq(providers.is_enabled, true));
//   return data.map((item) => ({
//     id: item.id,
//     name: item.name,
//   }));
// }
