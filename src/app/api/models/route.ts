//import { getDataSource } from "@/lib/db/data-source";
import { getProviders } from "@/lib/providers";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const providers = await getProviders();
  // const db = await getDataSource();
  return NextResponse.json(
    {
      providers,
      defaultModel: "modelscope/MiniMax/MiniMax-M2.1",
    },
    { status: 200 }
  );
}
