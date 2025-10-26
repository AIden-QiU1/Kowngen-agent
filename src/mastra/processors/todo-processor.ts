import type { Processor } from "@mastra/core/processors";
import type { MastraMessageV2 } from "@mastra/core/agent/message-list";
import { TripWire } from "@mastra/core/agent";
import { Todo } from "@/lib/types/todo";

type TodoPrefabOptions = {
  todos: Todo[];
};

export class TodoPrefab implements Processor {
  readonly name = "todo-prefab";
  private todos: Todo[];

  constructor(options: TodoPrefabOptions) {
    this.todos = options.todos;
  }

  processInput({
    messages,
    abort,
  }: {
    messages: MastraMessageV2[];
    abort: (reason?: string) => never;
  }): MastraMessageV2[] {
    return messages;
  }
}
