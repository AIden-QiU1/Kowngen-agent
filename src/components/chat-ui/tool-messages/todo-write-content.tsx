"use client";
import React, {
  ForwardedRef,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";
import { BaseToolMessageProps } from "./base-tool-message";
import { cn } from "@/lib/utils";
import {
  Queue,
  QueueItem,
  QueueItemContent,
  QueueItemIndicator,
  QueueList,
  QueueSection,
  QueueSectionContent,
  QueueSectionLabel,
  QueueSectionTrigger,
} from "@/components/ai-elements/queue";
import { Todo } from "@/lib/types/todo";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface TodoWriteContentRef {}

export const TodoWriteContent = React.forwardRef(
  (props: BaseToolMessageProps, ref: ForwardedRef<TodoWriteContentRef>) => {
    const { status, toolName, content, className, part } = props;

    const todos = (part.input as { todos: Todo[] })?.todos ?? [];

    return (
      <div className={className}>
        <Queue className="w-fit min-w-[300px]">
          <QueueSection>
            <QueueSectionTrigger>
              <QueueSectionLabel count={todos.length} label="Todo" />
            </QueueSectionTrigger>
            <QueueSectionContent>
              <QueueList>
                {todos.map((todo) => {
                  const isCompleted = todo.status === "completed";

                  return (
                    <QueueItem key={todo.id}>
                      <div className="flex items-center gap-2">
                        <QueueItemIndicator completed={isCompleted} />
                        <QueueItemContent completed={isCompleted}>
                          {todo.content}
                        </QueueItemContent>
                      </div>
                    </QueueItem>
                  );
                })}
              </QueueList>
            </QueueSectionContent>
          </QueueSection>
        </Queue>
      </div>
    );
  }
);

TodoWriteContent.displayName = "TodoWriteContent";
