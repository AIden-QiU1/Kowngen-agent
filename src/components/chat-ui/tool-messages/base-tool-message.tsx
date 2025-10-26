import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { ToolUIPart } from "ai";
import { CheckCircle2Icon, CircleX } from "lucide-react";
import React, { ForwardedRef, useImperativeHandle, useMemo } from "react";
import { WriteToolContent } from "./write-tool-content";
import { TodoWriteContent } from "./todo-write-content";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface BaseToolMessageProps {
  part: ToolUIPart;
  status: "done" | "running" | "error";
  toolName: string;
  content?: string;
  className?: string;
}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface BaseToolMessageRef {}

export const BaseToolMessage = React.forwardRef(
  (props: BaseToolMessageProps, ref: ForwardedRef<BaseToolMessageRef>) => {
    const { status, toolName, content, className, part } = props;
    useImperativeHandle(ref, () => ({}));

    const Component = useMemo(() => {
      if (toolName === "write") {
        return (
          <WriteToolContent
            part={part}
            status={status}
            toolName={toolName}
            content={content}
            className={className}
          />
        );
      }
      if (toolName === "todowrite") {
        return (
          <TodoWriteContent
            part={part}
            status={status}
            toolName={toolName}
            content={content}
            className={className}
          />
        );
      }
      return (
        <ToolContent>
          <ToolInput input={part.input} />
          {part.state === "output-available" && (
            <ToolOutput errorText={part.errorText} output={part.output} />
          )}
        </ToolContent>
      );
      return null;
    }, [part]);

    return (
      <div className={cn(className, "w-fit")}>
        <Tool>
          <ToolHeader type={part.type} state={part.state} />
          <ToolContent>
            {Component}
            {/* <ToolInput input={part.input} />
            {part.state === "output-available" && (
              <ToolOutput errorText={part.errorText} output={part.output} />
            )} */}
          </ToolContent>
        </Tool>
        {/* <Button
          size="sm"
          variant={status === "error" ? "destructive" : "outline"}
          className="flex flex-row gap-2 justify-between items-center"
        >
          <div className="flex flex-row gap-2 items-center">
            {status === "done" && <CheckCircle2Icon />}
            {status === "running" && <Spinner />}
            {status === "error" && <CircleX />}
            <span className="capitalize">{toolName}</span>
          </div>
          <small className="line-clamp-1 max-w-[200px] whitespace-normal">
            {content}
          </small>
        </Button> */}
      </div>
    );
  }
);

BaseToolMessage.displayName = "BaseToolMessage";
