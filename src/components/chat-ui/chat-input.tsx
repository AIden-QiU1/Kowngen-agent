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

export type ChatInputProps = Omit<PromptInputProps, "onSubmit"> & {
  onSubmit?: (e: PromptInputMessage, model?: string) => void;
  status?: ChatStatus;
  className?: string;
  input?: string;
  setInput?: (input: string) => void;
  onAbort?: () => void;
  showMic?: boolean;
  showWebSearch?: boolean;
  showModelSelect?: boolean;
};

export interface ChatInputRef {
  attachmentsClear: () => void;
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
    } = props;
    const attachmentRef = useRef<ChatInputAttachmentRef>(null);

    const [models] = useState<{ id: string; name: string }[]>([]);
    const [model, setModel] = useState<string | undefined>(undefined);
    const [webSearch, setWebSearch] = useState(false);
    const [useMicrophone, setUseMicrophone] = useState<boolean>(false);

    useEffect(() => {
      if (!model && models && models.length > 0) {
        setModel(models[0].id);
      }
    }, [models, model]);

    useImperativeHandle(ref, () => ({
      attachmentsClear: () => {
        attachmentRef.current?.clear();
      },
    }));

    const handleSubmit = () => {
      if (status == "streaming") {
        onAbort?.();
      }
    };
    return (
      <PromptInput
        onSubmit={(e) => onSubmit(e, model)}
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
              <PromptInputModelSelect
                onValueChange={(value) => {
                  if (value) setModel(value);
                }}
                value={model}
              >
                <PromptInputModelSelectTrigger>
                  <PromptInputModelSelectValue />
                </PromptInputModelSelectTrigger>
                <PromptInputModelSelectContent>
                  {models?.map((model) => (
                    <PromptInputModelSelectItem key={model.id} value={model.id}>
                      {model.name}
                    </PromptInputModelSelectItem>
                  ))}
                </PromptInputModelSelectContent>
              </PromptInputModelSelect>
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
