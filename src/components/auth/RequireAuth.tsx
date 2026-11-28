import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured } from "@/lib/supabase";
import { NotConnectedNotice } from "@/components/NotConnectedNotice";
import { Layout } from "@/components/layout/Layout";

interface Props {
  children: React.ReactNode;
  adminOnly?: boolean;
}

/** Sends signed-out visitors to /auth and back here after they log in. */
export function RequireAuth({ children, adminOnly = false }: Props) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (!isSupabaseConfigured) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24">
          <NotConnectedNotice />
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  if (adminOnly && !profile?.is_admin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
