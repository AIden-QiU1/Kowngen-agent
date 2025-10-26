import { getMastra } from "@/mastra";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const agents = await getMastra().getAgents();
  return NextResponse.json(agents, { status: 200 });
}
