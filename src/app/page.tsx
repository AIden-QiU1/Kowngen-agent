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
import { DefaultChatTransport } from "ai";
import { AlertCircleIcon, CopyIcon, Loader } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";

export default function Home() {
  const { currentModel } = useProviderStore();
  const [input, setInput] = useState("");
  const chatInputRef = useRef<ChatInputRef>(null);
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
  });

  const handleSubmit = async (message: PromptInputMessage, model?: string) => {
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

    for (const file of message.files || []) {
      //const postUrl = await generateUploadUrl();
      const response = await fetch(file.url);
      const blob = await response.blob();
      // const uploadfile = new File([blob], file.filename as string, {
      //   type: file.mediaType || "application/octet-stream",
      // });
      // const result = await fetch(postUrl, {
      //   method: "POST",
      //   headers: { "Content-Type": file.mediaType },
      //   body: uploadfile,
      // });
      // const data = await result.json();
      // const storageId = data.storageId as string;

      // const fileUrl = await getFileUrl({ storageId: storageId });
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
        },
      }
    );
    setInput("");
    chatInputRef.current?.attachmentsClear();
  };

  const handleAbort = () => {
    console.log("handleAbort");
    stop();
  };

  useEffect(() => {
    if (error) {
      toast.error("Error");
      clearError();
    }
  }, [error]);
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center px-5 pb-4">
      {messages.length == 0 && (
        <div className="mx-auto mt-10 mb-6 max-w-screen-lg px-4 text-center sm:mt-16 sm:mb-8 md:mt-20 md:mb-10">
          <h1 className="text-[36px] font-medium md:text-[48px]">
            Konwgen Agent
          </h1>
          <h2 className="mx-auto max-w-[300px] px-2 text-[14px] sm:max-w-none">
            Bring your weirdest, wildest, or most wonderful ideas to life with
            AI.
          </h2>
        </div>
      )}
      {messages.length > 0 && (
        <Conversation className="h-full w-full relative">
          <ConversationContent>
            {messages.map((message) => (
              <div key={message.id}>
                {message.role === "assistant" &&
                  message.parts.filter((part) => part.type === "source-url")
                    .length > 0 && (
                    <Sources>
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
                      return (
                        <Fragment key={`${message.id}-${i}`}>
                          <Message from={message.role}>
                            <MessageContent>
                              <Response>{part.text}</Response>
                            </MessageContent>
                          </Message>
                          {message.role === "assistant" && (
                            <Actions className="mt-2">
                              {/* <Action
                                onClick={() => regenerate()}
                                label="Retry"
                              >
                                <RefreshCcwIcon className="size-3" />
                              </Action> */}
                              <Action
                                onClick={() =>
                                  navigator.clipboard.writeText(part.text)
                                }
                                label="Copy"
                              >
                                <CopyIcon className="size-3" />
                              </Action>
                            </Actions>
                          )}
                        </Fragment>
                      );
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
                          className="w-full"
                          isStreaming={
                            status === "streaming" &&
                            i === message.parts.length - 1 &&
                            message.id === messages.at(-1)?.id
                          }
                        >
                          <ReasoningTrigger />
                          <ReasoningContent>{part.text}</ReasoningContent>
                        </Reasoning>
                      );
                    default:
                      return null;
                  }
                })}
              </div>
            ))}
            {status === "submitted" && <Loader />}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      )}

      <ChatInput
        showModelSelect
        ref={chatInputRef}
        input={input}
        setInput={setInput}
        onSubmit={handleSubmit}
        onAbort={handleAbort}
        status={status}
      ></ChatInput>
    </div>
  );
}
