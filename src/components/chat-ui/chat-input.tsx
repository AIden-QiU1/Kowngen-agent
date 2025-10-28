"use client";
import { GlobeIcon, MicIcon } from "lucide-react";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputButton,
  PromptInputMessage,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "../ai-elements/prompt-input";
import {
  ForwardedRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { ChatStatus } from "ai";
import { cn } from "@/lib/utils";
import {
  ChatInputAttachment,
  ChatInputAttachmentRef,
} from "@/components/chat-ui/chat-input-attachment";
import React from "react";

import { ChatModelSelect } from "./chat-model-select";

export type ChatInputProps = Omit<PromptInputProps, "onSubmit"> & {
  onSubmit?: (
    e: PromptInputMessage,
    model?: string,
    options?: { webSearch?: boolean }
  ) => void;
  status?: ChatStatus;
  className?: string;
  input?: string;
  setInput?: (input: string) => void;
  onAbort?: () => void;
  showMic?: boolean;
  showWebSearch?: boolean;
  showModelSelect?: boolean;
  defaultModel?: string;
};

export interface ChatInputRef {
  attachmentsClear: () => void;
  setModel: (model: string) => void;
}

export const ChatInput = React.forwardRef<ChatInputRef, ChatInputProps>(
  (props: ChatInputProps, ref: ForwardedRef<ChatInputRef>) => {
    const {
      onSubmit,
      status,
      className,
      input,
      setInput,
      onAbort,
      showMic = false,
      showWebSearch = false,
      showModelSelect = false,
      defaultModel,
    } = props;
    const attachmentRef = useRef<ChatInputAttachmentRef>(null);

    const [model, setModel] = useState<string | undefined>(defaultModel);
    const [webSearch, setWebSearch] = useState(false);
    const [useMicrophone, setUseMicrophone] = useState<boolean>(false);

    // useEffect(() => {
    //   setModel(defaultModel);
    // }, [defaultModel]);

    useImperativeHandle(ref, () => ({
      attachmentsClear: () => {
        attachmentRef.current?.clear();
      },
      setModel: (model: string) => {
        setModel(model);
      },
    }));

    const handleSubmit = () => {
      if (status == "streaming") {
        onAbort?.();
      }
    };
    return (
      <PromptInput
        onSubmit={(e) => onSubmit(e, model, { webSearch })}
        className={cn("flex flex-col relative", className)}
        globalDrop
        multiple
      >
        <PromptInputBody className="flex-1">
          {/* <PromptInputAttachments>
          {(attachment) => <PromptInputAttachment data={attachment} />}
        </PromptInputAttachments> */}
          <ChatInputAttachment ref={attachmentRef} />
          <PromptInputTextarea
            rows={4}
            onChange={(e) => setInput?.(e.target.value)}
            value={input}
          />
        </PromptInputBody>
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent>
                <PromptInputActionAddAttachments />
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
            {showMic && (
              <PromptInputButton
                onClick={() => setUseMicrophone(!useMicrophone)}
                variant={useMicrophone ? "default" : "ghost"}
              >
                <MicIcon size={16} />
                <span className="sr-only">Microphone</span>
              </PromptInputButton>
            )}
            {showWebSearch && (
              <PromptInputButton
                variant={webSearch ? "default" : "ghost"}
                onClick={() => setWebSearch(!webSearch)}
              >
                <GlobeIcon size={16} />
              </PromptInputButton>
            )}
            {showModelSelect && (
              <ChatModelSelect
                value={model}
                onChange={setModel}
              ></ChatModelSelect>
            )}
          </PromptInputTools>
          <PromptInputSubmit
            disabled={!input && !status}
            status={status}
            onClick={handleSubmit}
          />
        </PromptInputToolbar>
      </PromptInput>
    );
  }
);

ChatInput.displayName = "ChatInput";
