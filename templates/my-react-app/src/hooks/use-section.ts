import { useCallback } from "react";

export function useSection() {
  const next = useCallback(() => {
    window.dispatchEvent(new CustomEvent("app:section-next"));
  }, []);

  const why = useCallback((text: string) => {
    window.dispatchEvent(new CustomEvent("app:section-why", { detail: text }));
  }, []);

  return { next, why };
}
