"use client";

import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select";

type ProviderOption = {
  value: string;
  label: string;
};

export interface ApiModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    provider: string;
    apiKey: string;
  }) => void | Promise<void>;
  providers?: ProviderOption[];
  title?: string;
  description?: string;
  defaultProvider?: string;
}

export function ApiModal({
  open,
  onOpenChange,
  onSubmit,
  providers = [
    { value: "modelscope", label: "魔搭 modelscope" },
    { value: "zhipuai", label: "智谱 zhipuai" },
    // { value: "wanqing", label: "万擎 wanqing" },
  ],
  title = "API Key",
  description = "不会保存该apikey",
  defaultProvider,
}: ApiModalProps) {
  const [provider, setProvider] = React.useState<string>(
    defaultProvider ?? providers[0]?.value ?? ""
  );
  const [apiKey, setApiKey] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (defaultProvider) setProvider(defaultProvider);
  }, [defaultProvider]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!provider || !apiKey) {
      setError("请完整填写 Provider 与 API Key");
      return;
    }
    await onSubmit({ provider, apiKey });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4 ">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <div className="text-sm font-medium">Provider 供应商</div>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="选择供应商" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {providers.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">API Key</div>
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="ms-xxxxx-xxxxx"
            />
            <div>
              查看自己的Apikey
              <Button
                variant="link"
                onClick={() => {
                  window.open(
                    "https://www.modelscope.cn/my/myaccesstoken",
                    "_blank"
                  );
                }}
              >
                https://www.modelscope.cn/my/myaccesstoken
              </Button>
            </div>
          </div>

          {error ? (
            <div className="text-sm text-destructive">{error}</div>
          ) : null}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                关闭
              </Button>
            </DialogClose>
            <Button type="submit">确认</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default ApiModal;
