"use client";
import React, {
  ForwardedRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { ScrollArea } from "../ui/scroll-area";
import {
  WebPreview,
  WebPreviewBody,
  WebPreviewNavigation,
  WebPreviewNavigationButton,
} from "../ai-elements/web-preview";
import { DownloadIcon, RefreshCcwIcon } from "lucide-react";

export type ProjectListProps = Record<string, never>;

export type ProjectListRef = Record<string, never>;

interface ProjectDto {
  id: string;
  name: string;
  cover?: string | null;
  createdAt: string; // serialized ISO string from API
}

export const ProjectList = React.forwardRef(
  (props: ProjectListProps, ref: ForwardedRef<ProjectListRef>) => {
    useImperativeHandle(ref, () => ({}));

    const [projects, setProjects] = useState<ProjectDto[] | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [showModal, setShowModal] = useState<boolean>(false);
    const [currentProject, setCurrentProject] = useState<ProjectDto | null>(
      null
    );
    useEffect(() => {
      const abortController = new AbortController();
      const load = async () => {
        setLoading(true);
        setError(null);
        try {
          const res = await fetch("/api/projects", {
            method: "GET",
            signal: abortController.signal,
            headers: { "content-type": "application/json" },
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data: { projects: ProjectDto[] } = await res.json();
          setProjects(data.projects ?? []);
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
          setError((e as Error).message || "加载失败");
        } finally {
          setLoading(false);
        }
      };
      load();
      return () => abortController.abort();
    }, []);

    const content = useMemo(() => {
      if (loading) {
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="h-full">
                <CardHeader>
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-2/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-24" />
                </CardContent>
              </Card>
            ))}
          </div>
        );
      }
      if (error) {
        return <div className="text-sm text-red-500">加载失败：{error}</div>;
      }
      if (!projects || projects.length === 0) {
        return <></>;
      }
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 w-full">
          {projects.map((p) => {
            const created = new Date(p.createdAt);
            const createdText = isNaN(created.getTime())
              ? ""
              : created.toLocaleString();
            return (
              <Card
                key={p.id}
                className="h-full w-[300px] cursor-pointer"
                onClick={() => {
                  setShowModal(true);
                  setCurrentProject(p);
                }}
              >
                <CardHeader>
                  <div className="h-[180px] overflow-hidden rounded-2xl">
                    <img src={p.cover} className="w-full" />
                  </div>

                  <CardTitle className="truncate flex flex-col gap-2">
                    {p.name}
                    <br />
                    {createdText && (
                      <div className="text-xs text-muted-foreground">
                        创建于 {createdText}
                      </div>
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      );
    }, [loading, error, projects]);

    return (
      <>
        {content}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="w-[80vw] max-w-[calc(100%-2rem)] h-[80vh]">
            <DialogHeader>
              <DialogTitle>{currentProject?.name}</DialogTitle>
              <DialogDescription className="h-full">
                <WebPreview
                  defaultUrl={`/projects/${currentProject?.id}`}
                  onUrlChange={(url) => console.log("URL changed to:", url)}
                  className="h-full"
                >
                  <WebPreviewNavigation>
                    {/* <WebPreviewNavigationButton
              tooltip="Go back"
              onClick={() => console.log("Go back")}
            >
              <ArrowLeftIcon className="size-4" />
            </WebPreviewNavigationButton>
            <WebPreviewNavigationButton
              tooltip="Go forward"
              onClick={() => console.log("Go forward")}
            >
              <ArrowRightIcon className="size-4" />
            </WebPreviewNavigationButton> */}
                    {/* <WebPreviewNavigationButton
                          tooltip="Reload"
                          onClick={() => {
                            console.log("Reload");
                            setWebPreviewUrl((prev) => {
                              if (!prev) return prev;
                              const [base, hash = ""] = prev.split("#");
                              const sep = base.includes("?") ? "&" : "?";
                              const stamp = `reload_ts=${Date.now()}`;
                              return `${base}${sep}${stamp}${
                                hash ? `#${hash}` : ""
                              }`;
                            });
                          }}
                        >
                          <RefreshCcwIcon className="size-4" />
                        </WebPreviewNavigationButton> */}
                    {/* <WebPreviewUrl />
            <WebPreviewNavigationButton
              tooltip="Select"
              onClick={() => console.log("Select")}
            >
              <MousePointerClickIcon className="size-4" />
            </WebPreviewNavigationButton> */}
                    {/* <WebPreviewNavigationButton
              tooltip="Open in new tab"
              onClick={() => console.log("Open in new tab")}
            >
              <ExternalLinkIcon className="size-4" />
            </WebPreviewNavigationButton> */}
                    <WebPreviewNavigationButton
                      tooltip="Download"
                      onClick={() => console.log("Download")}
                    >
                      <DownloadIcon className="size-4" />
                    </WebPreviewNavigationButton>
                    {/* <WebPreviewNavigationButton
            tooltip="Maximize"
            onClick={() => setFullscreen(!fullscreen)}
          >
            <Maximize2Icon className="size-4" />
          </WebPreviewNavigationButton> */}
                  </WebPreviewNavigation>

                  <WebPreviewBody
                    src={
                      currentProject?.id
                        ? `/projects/${currentProject.id}`
                        : undefined
                    }
                  />

                  {/* <WebPreviewConsole logs={exampleLogs} /> */}
                </WebPreview>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </>
    );
  }
);

ProjectList.displayName = "ProjectList";
