"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Provider as ReduxProvider } from "react-redux";
import { TooltipProvider } from "@skerp/ui/components/tooltip";
import { store } from "@/store/store";
import { AuthBootstrap } from "@/features/auth";
import { ThemeProvider } from "@/features/theme/ThemeProvider";

/** Client-side providers wrapped around the whole app in the root layout. */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            // Avoid refetching on every mount/remount for data that's seconds
            // old. Screens that need fresher data set their own staleTime or
            // refetchInterval (which ignores staleTime for its own polling).
            staleTime: 30_000,
          },
        },
      }),
  );

  return (
    <ThemeProvider>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          {/* App-wide, so any component can show a tooltip without wrapping
              itself — permission hints in particular appear all over. Features
              that already nest their own provider keep working. */}
          <TooltipProvider delayDuration={200}>
            <AuthBootstrap>{children}</AuthBootstrap>
          </TooltipProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </ThemeProvider>
  );
}
