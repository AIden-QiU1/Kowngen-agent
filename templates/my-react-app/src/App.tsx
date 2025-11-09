import { useMemo, useState, useEffect, Suspense, lazy } from "react";
import type { ComponentType, LazyExoticComponent } from "react";
import outlinesJsonRaw from "./assets/outlines.json?raw";
import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "./lib/utils";
import { Streamdown } from "streamdown";
import { ScrollArea } from "@/components/ui/scroll-area";

type SectionProps = {
  title: string;
  description: string;
  goal: string;
  mode: string;
};

// 动态导入所有 section 组件（包括video版本）
const sectionModules = import.meta.glob<{
  default: ComponentType<SectionProps>;
}>("./components/sections/section-*.tsx");

const videoSectionModules = import.meta.glob<{
  default: ComponentType<SectionProps>;
}>("./components/sections/section-*-video.tsx");

// 合并所有section模块
const allSectionModules = {
  ...sectionModules,
  ...videoSectionModules
};

type SectionsType = Record<
  string,
  LazyExoticComponent<ComponentType<SectionProps>>
>;

type OutlineItem = {
  title: string;
  description: string;
  goal: string;
  mode: string;
};

type OutlinesData = {
  name: string;
  outlines: OutlineItem[];
};

function isOutlineItem(value: unknown): value is OutlineItem {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.title === "string" &&
    typeof v.description === "string" &&
    typeof v.goal === "string" &&
    typeof v.mode === "string"
  );
}

function isOutlinesData(value: unknown): value is OutlinesData {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v.name !== "string" || !Array.isArray(v.outlines)) return false;
  return v.outlines.every(isOutlineItem);
}

function safeParseOutlines(raw: string): OutlinesData | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isOutlinesData(parsed)) return parsed;
    return null;
  } catch {
    return null;
  }
}

function App() {
  const data = useMemo(() => safeParseOutlines(outlinesJsonRaw), []);

  const sections = useMemo<SectionsType>(() => {
    return Object.fromEntries(
      Object.entries(allSectionModules)
        .map(([path, importFn]) => {
          const match = path.match(/section-(\d+)(-video)?\.tsx$/);
          return match ? [`section${match[1]}`, lazy(importFn)] : null;
        })
        .filter(Boolean) as [
        string,
        LazyExoticComponent<ComponentType<SectionProps>>
      ][]
    );
  }, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [whyText, setWhyText] = useState("");

  // 监听来自 section 的 next 事件，触发弹窗
  useEffect(() => {
    const handleNext = () => {
      setActiveIndex(activeIndex + 1);
    };
    const handleWhy = (e: CustomEvent) => {
      setShowModal(true);
      setWhyText(e.detail);
    };
    window.addEventListener("app:section-next", handleNext as EventListener);
    window.addEventListener("app:section-why", handleWhy as EventListener);
    return () => {
      window.removeEventListener(
        "app:section-next",
        handleNext as EventListener
      );
      window.removeEventListener("app:section-why", handleWhy as EventListener);
    };
  }, []);

  // 过滤后的索引列表（映射到原始 outlines 下标）
  const visibleIndices = useMemo(() => {
    if (!data) return [] as number[];
    if (!query.trim()) return data.outlines.map((_, idx) => idx);
    const q = query.trim().toLowerCase();
    return data.outlines
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const hay =
          `${item.title} ${item.description} ${item.goal} ${item.mode}`.toLowerCase();
        return hay.includes(q);
      })
      .map(({ idx }) => idx);
  }, [data, query]);

  // 当过滤导致当前激活项不可见时，自动跳到首个可见项
  useEffect(() => {
    if (!data) return;
    if (visibleIndices.length === 0) return;
    if (!visibleIndices.includes(activeIndex)) {
      setActiveIndex(visibleIndices[0]);
    }
  }, [visibleIndices, activeIndex, data]);

  // 从 URL hash 初始化，并同步 activeIndex 到 hash
  useEffect(() => {
    if (!data) return;
    const applyFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      const match = hash.match(/^section(\d+)$/i);
      if (match) {
        const n = Number(match[1]);
        if (Number.isFinite(n) && n >= 1 && n <= data.outlines.length) {
          setActiveIndex(n - 1);
        }
      }
    };
    applyFromHash();
    window.addEventListener("hashchange", applyFromHash);
    return () => window.removeEventListener("hashchange", applyFromHash);
  }, [data]);

  useEffect(() => {
    if (!data) return;
    const n = activeIndex + 1;
    const newHash = `#section${n}`;
    if (window.location.hash !== newHash) {
      window.history.replaceState(null, "", newHash);
    }
  }, [activeIndex, data]);

  // 键盘上下选择
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (visibleIndices.length === 0) return;
      const currentPos = visibleIndices.indexOf(activeIndex);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextPos =
          currentPos >= 0
            ? Math.min(currentPos + 1, visibleIndices.length - 1)
            : 0;
        setActiveIndex(visibleIndices[nextPos]);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevPos = currentPos >= 0 ? Math.max(currentPos - 1, 0) : 0;
        setActiveIndex(visibleIndices[prevPos]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, visibleIndices]);

  if (!data) {
    return <div style={{ padding: 24 }}>无法加载大纲数据</div>;
  }

  const active = data.outlines[activeIndex] ?? null;

  return (
    <div className="flex h-screen max-w-full m-0 p-0 text-left">
      <aside className="w-72 border-r border-border p-4 overflow-y-auto">
        <div className="font-semibold text-lg mb-3">{data.name}</div>
        <div className="mb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索标题、描述、目标或模式..."
            className="w-full border rounded-md px-3 py-2 text-sm bg-background text-foreground border-border focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <nav>
          <ul className="list-none p-0 m-0 space-y-2">
            {visibleIndices.length === 0 ? (
              <li className="text-xs text-gray-500 px-1">无匹配结果</li>
            ) : (
              visibleIndices.map((idx) => {
                const item = data.outlines[idx];
                const isActive = idx === activeIndex;
                return (
                  <li key={idx}>
                    <button
                      onClick={() => setActiveIndex(idx)}
                      aria-current={isActive ? "true" : undefined}
                      className={
                        `w-full text-left border rounded-lg px-3 py-2 cursor-pointer text-foreground ` +
                        (isActive
                          ? "bg-indigo-50 border-indigo-500"
                          : "bg-transparent border-border hover:bg-muted")
                      }
                    >
                      <div className="font-semibold text-sm">{item.title}</div>
                      <div className="text-gray-500 text-xs mt-1">
                        {item.mode}
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </nav>
      </aside>
      <main className="flex-1 p-6 overflow-y-auto">
        {active ? (
          <Suspense fallback={<div>加载中...</div>}>
            {(() => {
              const sectionKey = `section${activeIndex + 1}`;
              const SectionComponent = sections[sectionKey];
              return SectionComponent ? (
                <SectionComponent {...active} />
              ) : (
                <div>未找到对应的组件：{sectionKey}</div>
              );
            })()}
          </Suspense>
        ) : (
          <div>
            {visibleIndices.length === 0
              ? "没有匹配的条目"
              : "请选择左侧的一个条目"}
          </div>
        )}
      </main>
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="w-[600px] max-w-[calc(100%-2rem)]">
          <DialogHeader>
            <DialogTitle>Why?</DialogTitle>
            <DialogDescription className="whitespace-pre-wrap">
              <ScrollArea className="h-[80vh] w-full rounded-md">
                <Streamdown
                  className={cn(
                    "size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                  )}
                >
                  {whyText}
                </Streamdown>
              </ScrollArea>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;
