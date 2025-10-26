"use client";
import { ToolUIPart } from "ai";
import React, { ForwardedRef, useImperativeHandle, useMemo } from "react";
import { BaseToolMessage, BaseToolMessageProps } from "./base-tool-message";
import { DeepResearchToolMessage } from "./deep-research-tool-message";

const components = {
  deepresearchtool: DeepResearchToolMessage,
} as const;

export interface ToolMessageProps {
  part: ToolUIPart;
  //   status: "done" | "running" | "error";
  //   toolName: string;
  //   content?: string;

  className?: string;
}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ToolMessageRef {}

export const ToolMessage = React.forwardRef(
  (props: ToolMessageProps, ref: ForwardedRef<ToolMessageRef>) => {
    const { part, className } = props;
    const toolName = useMemo(
      () => part.type.split("-")[1].toLowerCase(),
      [part.type]
    );
    const { content, status } = useMemo(() => {
      const inputString = Object.values(part?.input ?? {}).find(
        (value) => typeof value == "string"
      ) as string | undefined;
      const output = part?.output as { code?: string; message?: string };
      if (part.state === "output-available") {
        if (output?.code === "TOOL_EXECUTION_FAILED") {
          return {
            status: "error" as const,
            content: (output.message as string) ?? "",
          };
        } else {
          return { status: "done" as const, content: inputString ?? "" };
        }
      } else if (part.state === "input-available") {
        return { status: "running" as const, content: inputString ?? "" };
      } else if (part.state === "output-error") {
        return {
          status: "error" as const,
          content: (part.errorText as string) ?? "",
        };
      }
      return { status: "running" as const, content: inputString ?? "" };
    }, [part]);

    useImperativeHandle(ref, () => ({}));

    return (
      <div className={className}>
        <BaseToolMessage
          part={part}
          status={status}
          toolName={toolName}
          content={content}
        ></BaseToolMessage>
      </div>
    );
  }
);

ToolMessage.displayName = "ToolMessage";
