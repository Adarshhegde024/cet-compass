import { DatabaseZap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/** Shown wherever a feature needs Supabase but the project keys aren't set yet. */
export function NotConnectedNotice({ feature = "This feature" }: { feature?: string }) {
  return (
    <Card className="max-w-xl mx-auto border-dashed">
      <CardContent className="py-10 text-center space-y-3">
        <DatabaseZap className="h-10 w-10 mx-auto text-muted-foreground" aria-hidden />
        <h2 className="font-display text-xl font-bold">Database not connected yet</h2>
        <p className="text-muted-foreground text-sm">
          {feature} needs the CET Navigator database. Add <code>VITE_SUPABASE_URL</code> and{" "}
          <code>VITE_SUPABASE_ANON_KEY</code> to the environment and rebuild.
        </p>
      </CardContent>
    </Card>
  );
}
