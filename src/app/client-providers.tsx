"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { fetcher } from "@/lib/swr";
import { Toaster } from "sonner";
import { SWRConfig } from "swr";

export default function ClientProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <SWRConfig
        value={{
          fetcher,
          dedupingInterval: 2000,
          revalidateOnFocus: false,
          shouldRetryOnError: false,
        }}
      >
        {children}
      </SWRConfig>
      <Toaster />
    </ThemeProvider>
  );
}
