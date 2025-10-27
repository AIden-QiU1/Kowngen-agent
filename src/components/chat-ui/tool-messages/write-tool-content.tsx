import React, {
  ForwardedRef,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";
import { BaseToolMessageProps } from "./base-tool-message";
import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/ai-elements/code-block";
import { Streamdown } from "streamdown";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface WriteToolContentRef {}

export const WriteToolContent = React.forwardRef(
  (props: BaseToolMessageProps, ref: ForwardedRef<WriteToolContentRef>) => {
    const { status, toolName, content, className, part } = props;

    useImperativeHandle(ref, () => ({}));

    const input = part.input as { file_path: string; content: string };

    return (
      <>
        <div className={cn("space-y-2 overflow-hidden p-4", className)}>
          <h4 className="font-medium text-muted-foreground text-xs p-4 tracking-wide">
            {input?.file_path}
          </h4>
          <div className="rounded-md bg-muted/50">
            <Streamdown className="size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
              {input?.content}
            </Streamdown>
            {/* <CodeBlock code={part.input.content} language="text" /> */}
          </div>
        </div>
        <div></div>
      </>
    );
  }
);

WriteToolContent.displayName = "WriteToolContent";
