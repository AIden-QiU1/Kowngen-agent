/* eslint-disable @typescript-eslint/no-empty-object-type */
"use client";
import React, { useEffect, useState } from "react";
import {
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
} from "../ai-elements/prompt-input";
import { useProviders } from "@/hooks/use-providers";
import { useProviderStore } from "@/store/index";

export type ChatModelSelectProps = {
  className?: string;
  defaultModel?: string;
  value?: string;
  onChange?: (model: string) => void;
};

export interface ChatModelSelectRef {}

export const ChatModelSelect = React.forwardRef<
  ChatModelSelectRef,
  ChatModelSelectProps
>((props, ref) => {
  const { className, defaultModel, value, onChange } = props;
  const { data: providers } = useProviders();
  const { currentModel, setCurrentModel } = useProviderStore();

  useEffect(() => {
    if (defaultModel) {
      onChange?.(defaultModel);
    }
  }, [defaultModel]);

  useEffect(() => {
    if (currentModel && !value) {
      onChange?.(currentModel);
    }
  }, [currentModel]);

  return (
    <PromptInputModelSelect
      onValueChange={(value) => {
        if (value) {
          onChange?.(value);
          setCurrentModel(value);
        }
      }}
      value={value}
    >
      <PromptInputModelSelectTrigger>
        <PromptInputModelSelectValue />
      </PromptInputModelSelectTrigger>
      <PromptInputModelSelectContent>
        {providers?.map((provider) => (
          <div key={provider.id}>
            <small>{provider.name}</small>
            {provider.models.map((model) => (
              <PromptInputModelSelectItem key={model.id} value={model.id}>
                {model.name}
              </PromptInputModelSelectItem>
            ))}
          </div>
        ))}
      </PromptInputModelSelectContent>
    </PromptInputModelSelect>
  );
});

ChatModelSelect.displayName = "ChatModelSelect";
