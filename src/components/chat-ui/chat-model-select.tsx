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
import { Loader2Icon } from "lucide-react";
import { Spinner } from "../ui/spinner";
import { SelectLabel } from "../ui/select";

export type ChatModelSelectProps = {
  className?: string;
  value?: string;
  onChange?: (model: string) => void;
};

export interface ChatModelSelectRef {}

export const ChatModelSelect = React.forwardRef<
  ChatModelSelectRef,
  ChatModelSelectProps
>((props, ref) => {
  const { className, value, onChange } = props;
  const { data, isLoading } = useProviders();
  const { defaultModel, setDefaultModel } = useProviderStore();

  useEffect(() => {
    if (defaultModel) {
      onChange?.(defaultModel);
    }
  }, [defaultModel]);

  // useEffect(() => {
  //   if (defaultModel && !value) {
  //     onChange?.(defaultModel);
  //   }
  // }, [defaultModel]);

  return (
    <PromptInputModelSelect
      onValueChange={(value) => {
        if (value) {
          onChange?.(value);
          setDefaultModel(value);
        }
      }}
      value={value}
      disabled={isLoading}
    >
      <PromptInputModelSelectTrigger>
        <PromptInputModelSelectValue
          placeholder={
            isLoading ? (
              <div className="flex items-center gap-2">
                {" "}
                <Spinner /> Loading...
              </div>
            ) : undefined
          }
        />
      </PromptInputModelSelectTrigger>
      <PromptInputModelSelectContent>
        {isLoading ? (
          <div className="p-2 text-sm text-muted-foreground">
            <Spinner />
          </div>
        ) : (
          data.providers
            ?.filter(
              (provider) => provider.models && provider.models?.length > 0
            )
            ?.map((provider) => (
              <div key={provider.id}>
                <small className="text-xs text-muted-foreground">
                  {provider.name}
                </small>

                {provider.models.map((model) => (
                  <PromptInputModelSelectItem
                    key={model.id}
                    value={`${provider.id}/${model.id}`}
                  >
                    {model.name}
                  </PromptInputModelSelectItem>
                ))}
              </div>
            ))
        )}
      </PromptInputModelSelectContent>
    </PromptInputModelSelect>
  );
});

ChatModelSelect.displayName = "ChatModelSelect";
