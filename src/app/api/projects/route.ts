import { getDataSource } from "@/lib/db/data-source";
import { Projects } from "@/lib/db/schema";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const db = await getDataSource();
  const url = new URL(req.url);
  const searchParams = url.searchParams;

  const parsedPage = Number(searchParams.get("page") ?? "1");
  const parsedPageSize = Number(searchParams.get("pageSize") ?? "9");

  const page =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;
  const pageSizeRaw =
    Number.isFinite(parsedPageSize) && parsedPageSize > 0
      ? Math.floor(parsedPageSize)
      : 9;
  const pageSize = Math.min(50, Math.max(1, pageSizeRaw));

  const repo = db.getRepository(Projects);

  const [projects, total] = await repo.findAndCount({
    order: { createdAt: "DESC" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return NextResponse.json(
    { projects, total, page, pageSize },
    { status: 200 }
  );
}
