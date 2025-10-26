import { getDataSource } from "@/lib/db/data-source";
import { Projects } from "@/lib/db/schema";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const db = await getDataSource();
  const projects = await db.getRepository(Projects).find();
  return NextResponse.json({ projects }, { status: 200 });
}
