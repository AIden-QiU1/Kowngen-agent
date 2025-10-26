import type { Processor } from "@mastra/core/processors";
import type { MastraMessageV2 } from "@mastra/core/agent/message-list";
import { TripWire } from "@mastra/core/agent";

type MessageLengthLimiterOptions = {
  maxLength?: number;
  strategy?: "block" | "warn" | "truncate";
};

export class MessageLengthLimiter implements Processor {
  readonly name = "message-length-limiter";
  private maxLength: number;
  private strategy: "block" | "warn" | "truncate";

  constructor(options: MessageLengthLimiterOptions | number = {}) {
    if (typeof options === "number") {
      this.maxLength = options;
      this.strategy = "block";
    } else {
      this.maxLength = options.maxLength ?? 1000;
      this.strategy = options.strategy ?? "block";
    }
  }

  processInput({
    messages,
    abort,
  }: {
    messages: MastraMessageV2[];
    abort: (reason?: string) => never;
  }): MastraMessageV2[] {
    try {
      const totalLength = messages.reduce((sum, msg) => {
        return (
          sum +
          msg.content.parts
            .filter((part) => part.type === "text")
            .reduce((partSum, part) => partSum + (part as any).text.length, 0)
        );
      }, 0);

      if (totalLength > this.maxLength) {
        switch (this.strategy) {
          case "block":
            abort(
              `Message too long: ${totalLength} characters (max: ${this.maxLength})`
            );
            break;
          case "warn":
            console.warn(
              `Warning: Message length ${totalLength} exceeds recommended limit of ${this.maxLength} characters`
            );
            break;
          case "truncate":
            return this.truncateMessages(messages, this.maxLength);
        }
      }
    } catch (error) {
      if (error instanceof TripWire) {
        throw error;
      }
      throw new Error(
        `Length validation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }

    return messages;
  }

  private truncateMessages(
    messages: MastraMessageV2[],
    maxLength: number
  ): MastraMessageV2[] {
    const truncatedMessages = [...messages];
    let currentLength = 0;

    for (let i = 0; i < truncatedMessages.length; i++) {
      const message = truncatedMessages[i];
      const parts = [...message.content.parts];

      for (let j = 0; j < parts.length; j++) {
        const part = parts[j];
        if (part.type === "text") {
          const textPart = part as any;
          const partLength = textPart.text.length;

          if (currentLength + partLength > maxLength) {
            const remainingChars = maxLength - currentLength;
            if (remainingChars > 0) {
              textPart.text =
                textPart.text.substring(0, remainingChars) + "...";
            } else {
              parts.splice(j);
              break;
            }
            currentLength = maxLength;
            break;
          }
          currentLength += partLength;
        }
      }

      truncatedMessages[i] = {
        ...message,
        content: { ...message.content, parts },
      };

      if (currentLength >= maxLength) {
        truncatedMessages.splice(i + 1);
        break;
      }
    }

    return truncatedMessages;
  }
}
