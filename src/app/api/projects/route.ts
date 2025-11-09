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

  // TypeORM 返回 Entity 实例，需要转换为 DTO (Data Transfer Objects)
  // 这是官方推荐的最佳实践，避免在 Next.js standalone 构建中序列化问题
  // 参考: https://darraghoriordan.medium.com/postgresql-and-typeorm-9-tips-tricks-and-common-issues-9f1791b79699
  const plainProjects = projects.map((p: Projects) => ({
    id: p.id,
    name: p.name,
    cover: p.cover ?? null,
    path: p.path,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
    model: p.model ?? null,
  }));

  return NextResponse.json(
    { projects: plainProjects, total, page, pageSize },
    { status: 200 }
  );
}
