export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
      return "application/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".svg":
      return "image/svg+xml";
    case ".json":
      return "application/json; charset=utf-8";
    case ".map":
      return "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    case ".ico":
      return "image/x-icon";
    default:
      return "application/octet-stream";
  }
}

function isWithin(parent: string, child: string): boolean {
  const rp = path.resolve(parent) + path.sep;
  const rc = path.resolve(child);
  return rc.startsWith(rp);
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ path?: string[] }> }
) {
  const { path: pathArray } = await context.params;
  const id = pathArray.shift();
  const reqPath = pathArray?.join("/") ?? "index.html";
  let projectsDir = process.env.WEBSITES_PATH;

  if (!path.isAbsolute(projectsDir)) {
    projectsDir = path.resolve(process.cwd(), projectsDir);
  }
  if (!fs.existsSync(projectsDir)) {
    await fs.promises.mkdir(projectsDir, { recursive: true });
  }
  const distDir = path.join(projectsDir, id);
  if (!fs.existsSync(distDir)) {
    return new Response("Not found", { status: 404 });
  }

  let filePath = path.join(distDir, reqPath);
  const exists = fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  if (!exists || path.extname(reqPath) === "") {
    filePath = path.join(distDir, "index.html");
  }
  if (!isWithin(distDir, filePath)) {
    return new Response("Not found", { status: 404 });
  }
  const nodeStream = fs.createReadStream(filePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;
  const contentType = getContentType(filePath);
  const headers = new Headers({
    "Content-Type": contentType,
    "Cache-Control": contentType.startsWith("text/html")
      ? "no-store"
      : "public, max-age=31536000, immutable",
  });
  return new Response(webStream, { headers });
}

export const HEAD = GET;
