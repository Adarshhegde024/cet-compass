import { describe, expect, it } from "vitest";
import { createElement as h, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/contexts/AuthContext";
import { TooltipProvider } from "@/components/ui/tooltip";

// Renders each page without a database connection to catch render-time crashes.
const pages: [string, () => Promise<{ default: ComponentType } | Record<string, ComponentType>>, string?][] = [
  ["/", () => import("@/pages/Index")],
  ["/predictor?rank=1000&category=2AG", () => import("@/pages/Predictor")],
  ["/colleges", () => import("@/pages/Colleges")],
  ["/auth?mode=register", () => import("@/pages/Auth")],
  ["/reset-password", () => import("@/pages/ResetPassword")],
  ["/how-it-works", () => import("@/pages/HowItWorks")],
  ["/about", () => import("@/pages/About")],
  ["/privacy", () => import("@/pages/Legal"), "Privacy"],
  ["/terms", () => import("@/pages/Legal"), "Terms"],
];

describe("pages render", () => {
  for (const [url, load, named] of pages) {
    it(url, async () => {
      const mod = await load();
      const Page = (named ? (mod as Record<string, ComponentType>)[named] : (mod as { default: ComponentType }).default)!;
      const html = renderToString(
        h(QueryClientProvider, { client: new QueryClient() },
          h(AuthProvider, null,
            h(TooltipProvider, null,
              h(StaticRouter, { location: url }, h(Page))))),
      );
      expect(html.length).toBeGreaterThan(200);
    });
  }
});
