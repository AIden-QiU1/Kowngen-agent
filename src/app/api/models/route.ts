import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const models = [
    {
      id: "modelscope",
      name: "ModelScope",
      models: [
        { id: "ZhipuAI/GLM-4.6", name: "GLM-4.6" },
        { id: "iic/Tongyi-DeepResearch-30B-A3B", name: "DeepResearch-30B-A3B" },
        { id: "deepseek-ai/DeepSeek-V3.2-Exp", name: "DeepSeek-V3.2-Exp" },
        { id: "Qwen/Qwen3-VL-235B-A22B-Instruct", name: "Qwen3-VL" },
      ],
    },
  ];
  return NextResponse.json(models, { status: 200 });
}
