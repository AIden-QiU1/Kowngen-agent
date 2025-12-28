"use client";
import { Action, Actions } from "@/components/ai-elements/actions";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/sources";
import { Response } from "@/components/ai-elements/response";
import { ChatInput, ChatInputRef } from "@/components/chat-ui/chat-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useProviderStore } from "@/store";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, ToolUIPart, UIMessagePart } from "ai";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleStop,
  CircleX,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  HomeIcon,
  Loader,
  Maximize2Icon,
  MousePointerClickIcon,
  RefreshCcwIcon,
  Trash2,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { BaseToolMessage } from "@/components/chat-ui/tool-messages/base-tool-message";
import { ToolMessage } from "@/components/chat-ui/tool-messages";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import {
  WebPreview,
  WebPreviewBody,
  WebPreviewConsole,
  WebPreviewNavigation,
  WebPreviewNavigationButton,
  WebPreviewUrl,
} from "@/components/ai-elements/web-preview";
import { ProjectList } from "@/components/projects/project-list";
import ApiModal from "@/components/modelspoce/api-modal";

export default function Home() {
  const [input, setInput] = useState("");
  const chatInputRef = useRef<ChatInputRef>(null);
  const [showWebPreview, setShowWebPreview] = useState(false);
  const [webPreviewUrl, setWebPreviewUrl] = useState<string>("");
  const [showApiModal, setShowApiModal] = useState(false);
  const [generatingProject, setGeneratingProject] = useState<{
    projectId: string;
    projectName: string;
    startTime: number;
  } | null>(null);

  const [apiInfo, setApiInfo] = useState<{ apiKey: string; provider: string }>({
    apiKey: "",
    provider: "modelscope",
  });
  const prompts = ["介绍日食,请创建课程", "讲述黑洞的形成过程,请创建课程"];

  // 页面加载时恢复生成状态
  useEffect(() => {
    const saved = localStorage.getItem("generatingProject");
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setGeneratingProject(data);
        toast.info(`正在生成课程: ${data.projectName}`, {
          duration: 5000,
        });
      } catch (e) {
        console.error("Failed to parse generatingProject:", e);
        localStorage.removeItem("generatingProject");
      }
    }
  }, []);
  const {
    messages,
    setMessages,
    sendMessage,
    status,
    error,
    stop,
    clearError,
  } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: (data) => {
        console.log(data);
        return {
          body: {
            id: data.id,
            message: data.messages,
            ...data.body,
          },
        };
      },
    }),
    onFinish: (message) => {
      console.log(message);
      //debugger;
    },
    onData: (dataPart) => {
      console.log(dataPart);
      // Handle transient notifications
      if (dataPart.type === "data-publish-success") {
        setShowWebPreview(true);
        let url = (dataPart.data as { url: string })?.url;
        const [base, hash = ""] = url.split("#");
        const sep = base.includes("?") ? "&" : "?";
        const stamp = `reload_ts=${Date.now()}`;
        url = `${base}${sep}${stamp}${hash ? `#${hash}` : ""}`;
        setWebPreviewUrl(url);
      } else if (dataPart.type === "data-generation-start") {
        // 保存生成状态到localStorage
        const data = dataPart.data as {
          projectId: string;
          projectName: string;
          startTime: number;
        };
        localStorage.setItem("generatingProject", JSON.stringify(data));
        setGeneratingProject(data);
        toast.info(`开始生成课程: ${data.projectName}`);
      } else if (dataPart.type === "data-generation-complete") {
        // 清除localStorage中的生成状态
        const data = dataPart.data as { projectId: string };
        localStorage.removeItem("generatingProject");
        setGeneratingProject(null);
        toast.success("课程生成完成！");
      }
    },
    onError: (error) => {
      console.error(error);
      toast.error(error.message);
      //clearError();
    },
  });

  const handleSubmit = async (
    message: PromptInputMessage,
    model?: string,
    options?: { webSearch?: boolean }
  ) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);

    if (!(hasText || hasAttachments)) {
      return;
    }
    if (!model) {
      toast.error("Please select a model");
      return;
    }
    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result); // result 是 base64 编码字符串
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
    clearError();

    for (const file of message.files || []) {
      const response = await fetch(file.url);
      const blob = await response.blob();
      file.url = (await blobToBase64(blob)) as string;
    }

    sendMessage(
      {
        text: message.text || "Sent with attachments",
        files: message.files,
      },
      {
        body: {
          model: model,
          webSearch: options?.webSearch,
        },
        headers: {
          PROVIDER: apiInfo.provider,
          API_KEY: apiInfo.apiKey,
        },
      }
    );
    setInput("");
    chatInputRef.current?.attachmentsClear();
  };

  const handleAbort = () => {
    console.log("handleAbort");
    stop();
    setMessages([]);
    setShowWebPreview(false);
  };

  return (
    <div className="flex h-screen w-full flex-row items-center justify-center pb-4 gap-2">
      {/* <iframe
        src="/parts/my-react-app/"
        style={{ width: "100%", height: 600, border: "none" }}
      /> */}

      {/* <pre className="whitespace-pre-wrap">
        {JSON.stringify(messages, null, 2)}
      </pre> */}
      <div
        className={`min-w-[400px] ${
          showWebPreview ? "" : "w-[80vw]"
        } pl-4 h-screen flex flex-col items-center justify-center `}
      >
        {messages.length == 0 && (
          <div className="max-w-screen-lg text-center w-full mb-4">
            <h1 className="text-[36px] font-medium md:text-[48px]">启智之门</h1>

            {generatingProject && (
              <Alert className="mt-4 mb-4 bg-blue-50 border-blue-200">
                <Loader className="size-4 animate-spin" />
                <AlertTitle className="font-bold">正在生成课程</AlertTitle>
                <AlertDescription>
                  <div className="text-left">
                    <p className="font-medium">
                      {generatingProject.projectName}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      开始时间:{" "}
                      {new Date(generatingProject.startTime).toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      预计需要 5-10 分钟，请耐心等待...
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      💡 提示: 生成完成后会自动显示在项目列表中
                    </p>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <div className="mt-4">
              <ProjectList></ProjectList>
            </div>
          </div>
        )}
        {messages.length > 0 && (
          <Conversation className="h-full w-full relative py-4">
            <ConversationContent>
              {messages.map((message) => (
                <div key={message.id} className="flex flex-col gap-2">
                  {message.role === "assistant" &&
                    message.parts.filter((part) => part.type === "source-url")
                      .length > 0 && (
                      <Sources key={message.id}>
                        <SourcesTrigger
                          count={
                            message.parts.filter(
                              (part) => part.type === "source-url"
                            ).length
                          }
                        />
                        {message.parts
                          .filter((part) => part.type === "source-url")
                          .map((part, i) => (
                            <SourcesContent key={`${message.id}-${i}`}>
                              <Source
                                key={`${message.id}-${i}`}
                                href={part.url}
                                title={part.url}
                              />
                            </SourcesContent>
                          ))}
                      </Sources>
                    )}

                  {message.parts.map((part, i) => {
                    switch (part.type) {
                      case "text":
                        if (part.text.trim()) {
                          return (
                            <Fragment key={`${message.id}-${i}`}>
                              <Message from={message.role}>
                                <MessageContent>
                                  <Response>{part.text}</Response>
                                </MessageContent>
                              </Message>
                              {/* {message.role === "assistant" && (
                              <Actions className="mt-2">
                                <Action
                                onClick={() => regenerate()}
                                label="Retry"
                              >
                                <RefreshCcwIcon className="size-3" />
                              </Action>
                                <Action
                                  onClick={() =>
                                    navigator.clipboard.writeText(part.text)
                                  }
                                  label="Copy"
                                >
                                  <CopyIcon className="size-3" />
                                </Action>
                              </Actions>
                            )} */}
                            </Fragment>
                          );
                        }
                        return null;
                      case "file":
                        if (part.mediaType?.startsWith("image/")) {
                          return (
                            <div
                              key={`${message.id}-image-${i}`}
                              className={`w-full flex ${
                                message.role == "user"
                                  ? "items-end justify-end"
                                  : ""
                              }`}
                            >
                              <Image
                                src={part.url}
                                width={300}
                                height={300}
                                alt={`attachment-${i}`}
                              />
                            </div>
                          );
                        } else if (part.mediaType === "application/pdf") {
                          return (
                            <iframe
                              key={`${message.id}-pdf-${i}`}
                              src={part.url}
                              width={500}
                              height={600}
                              title={`pdf-${i}`}
                              className={`w-full flex ${
                                message.role == "user"
                                  ? "items-end justify-end"
                                  : ""
                              }`}
                            />
                          );
                        } else return null;
                      case "reasoning":
                        return (
                          <Reasoning
                            key={`${message.id}-${i}`}
                            className="w-fit"
                            isStreaming={
                              status === "streaming" &&
                              i === message.parts.length - 1 &&
                              message.id === messages.at(-1)?.id
                            }
                          >
                            <ReasoningTrigger />
                            <ReasoningContent className="whitespace-pre-wrap">
                              {part.text}
                            </ReasoningContent>
                          </Reasoning>
                        );
                      default:
                        if (part.type.startsWith("tool-")) {
                          return (
                            <ToolMessage
                              key={(part as ToolUIPart).toolCallId}
                              part={part as ToolUIPart}
                            />
                          );
                        }
                        return null;
                    }
                  })}
                </div>
              ))}
              {status === "submitted" && <Loader className="animate-spin" />}
              {error && (
                <Alert variant="destructive" className="bg-red-200 w-fit">
                  <AlertTitle className="font-extrabold">Error</AlertTitle>
                  <AlertDescription>{error.message}</AlertDescription>
                </Alert>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>
        )}

        {messages.length == 0 && (
          <>
            <Alert className="mb-3">
              <AlertTitle className="font-extrabold">
                由于默认为共用的ApiKey会出现 Many Requests
                问题，请自行设置ApiKey，推荐使用GLM-4.6模型{" "}
                <Button variant="link" onClick={() => setShowApiModal(true)}>
                  点击设置
                </Button>
              </AlertTitle>
            </Alert>
            <ChatInput
              showModelSelect
              showWebSearch
              ref={chatInputRef}
              input={input}
              setInput={setInput}
              onSubmit={handleSubmit}
              onAbort={handleAbort}
              status={status}
            ></ChatInput>
            <div className="flex flex-wrap gap-2 w-full mt-4">
              <Suggestions>
                {prompts.map((prompt) => (
                  <Suggestion
                    key={prompt}
                    suggestion={prompt}
                    onClick={() => setInput(prompt)}
                  />
                ))}
              </Suggestions>
            </div>
          </>
        )}
        {status == "streaming" && (
          <Button variant="destructive" onClick={handleAbort}>
            <CircleStop />
            停止
          </Button>
        )}
        {(status == "error" || status == "ready") && messages.length > 0 && (
          <Button onClick={handleAbort}>
            <HomeIcon />
            主页
          </Button>
        )}

        {/* <Button
          onClick={() => {
            setWebPreviewUrl("https://www.baidu.com");
          }}
        >
          {showWebPreview ? "Hide Web Preview" : "Show Web Preview"}
        </Button> */}
      </div>
      <ApiModal
        open={showApiModal}
        onOpenChange={setShowApiModal}
        onSubmit={(data) => {
          setApiInfo(data);
          if (data.provider === "modelscope") {
            chatInputRef.current?.setModel("modelscope/ZhipuAI/GLM-4.6");
          } else if (data.provider === "zhipuai") {
            chatInputRef.current?.setModel("zhipuai/glm-4.6");
          } else if (data.provider === "wanqing") {
            chatInputRef.current?.setModel("wanqing/KAT-Coder-Pro-V1");
          }
        }}
      />

      <div
        className={`flex-1 h-full p-4 ${
          showWebPreview ? "w-[80vw]" : "hidden"
        }`}
      >
        <WebPreview
          defaultUrl="/"
          onUrlChange={(url) => console.log("URL changed to:", url)}
          className="flex-1"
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
            <WebPreviewNavigationButton
              tooltip="Reload"
              onClick={() => {
                console.log("Reload");
                setWebPreviewUrl((prev) => {
                  if (!prev) return prev;
                  const [base, hash = ""] = prev.split("#");
                  const sep = base.includes("?") ? "&" : "?";
                  const stamp = `reload_ts=${Date.now()}`;
                  return `${base}${sep}${stamp}${hash ? `#${hash}` : ""}`;
                });
              }}
            >
              <RefreshCcwIcon className="size-4" />
            </WebPreviewNavigationButton>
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

          <WebPreviewBody src={webPreviewUrl} />

          {/* <WebPreviewConsole logs={exampleLogs} /> */}
        </WebPreview>
      </div>
    </div>
  );
}
