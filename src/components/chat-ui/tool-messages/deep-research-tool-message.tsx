import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { CheckCircle2Icon, CircleX } from "lucide-react";
import React, { ForwardedRef, useImperativeHandle } from "react";
import { BaseToolMessageProps } from "./base-tool-message";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface DeepResearchToolMessageRef {}

export const DeepResearchToolMessage = React.forwardRef(
  (
    props: BaseToolMessageProps,
    ref: ForwardedRef<DeepResearchToolMessageRef>
  ) => {
    const { status, toolName, content, className, part } = props;

    useImperativeHandle(ref, () => ({}));

    return (
      <div className={className}>
        <Button
          size="sm"
          variant={status === "error" ? "destructive" : "outline"}
          className="flex flex-row gap-2 justify-between items-center"
        >
          <div className="flex flex-row gap-2 items-center">
            {status === "done" && <CheckCircle2Icon />}
            {status === "running" && <Spinner />}
            {status === "error" && <CircleX />}
            <span className="capitalize">{toolName + "123213"} </span>
          </div>
          <small className="line-clamp-1 max-w-[200px] whitespace-normal">
            {content}
          </small>
        </Button>
      </div>
    );
  }
);

DeepResearchToolMessage.displayName = "DeepResearchToolMessage";
