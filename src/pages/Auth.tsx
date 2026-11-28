import { useState, useEffect } from "react";
import { useSearchParams, Link, useNavigate, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { GraduationCap, Mail, Lock, User, Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Mode = "login" | "register" | "forgot";

/** Only allow redirects back to pages on this site. */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const isLogin = mode === "login";
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const next = safeNext(searchParams.get("next"));
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    setMode(searchParams.get("mode") === "register" ? "register" : "login");
  }, [searchParams]);

  useEffect(() => {
    setError(null);
    setNotice(null);
  }, [mode]);

  if (!loading && user) return <Navigate to={next} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!supabase) {
      setError("Login isn't available yet: the database isn't connected.");
      return;
    }
    const email = formData.email.trim();
    if (mode !== "forgot" && formData.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password: formData.password });
        if (err) throw err;
        toast.success("Welcome back!");
        navigate(next, { replace: true });
      } else if (mode === "register") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password: formData.password,
          options: {
            data: { full_name: formData.name.trim() },
            emailRedirectTo: `${window.location.origin}/dashboard`,
          },
        });
        if (err) throw err;
        if (data.session) {
          toast.success("Account created!");
          navigate("/dashboard", { replace: true });
        } else {
          setNotice(`We sent a confirmation link to ${email}. Open it to activate your account, then log in.`);
        }
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) throw err;
        setNotice(`If an account exists for ${email}, a password reset link is on its way.`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(message === "Invalid login credentials" ? "Email or password is incorrect." : message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 gradient-hero relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-72 h-72 bg-accent/20 rounded-full blur-3xl animate-pulse-glow" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/30 rounded-full blur-3xl animate-pulse-glow" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-center px-16">
          <Link to="/" className="flex items-center gap-2 mb-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-lg">
              <GraduationCap className="h-7 w-7 text-primary-foreground" />
            </div>
            <span className="font-display text-2xl font-bold text-primary-foreground">
              CET Navigator
            </span>
          </Link>
          
          <h1 className="font-display text-4xl font-bold text-primary-foreground mb-6">
            {isLogin ? "Welcome Back!" : "Start Your Journey"}
          </h1>
          <p className="text-primary-foreground/80 text-lg max-w-md">
            {isLogin
              ? "Login to access your personalized dashboard, AI counsellor, and smart recommendations."
              : "Join thousands of KCET aspirants who are making smarter college decisions with CET Navigator."}
          </p>

          <div className="mt-12 space-y-4">
            {[
              "AI-powered college recommendations",
              "Real-time cutoff updates",
              "Personalized counselling assistant",
            ].map((feature, index) => (
              <motion.div
                key={feature}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                className="flex items-center gap-3"
              >
                <div className="h-2 w-2 rounded-full bg-accent" />
                <span className="text-primary-foreground/80">{feature}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card variant="elevated" className="border-0 shadow-xl">
              <CardHeader className="text-center pb-2">
                <div className="flex lg:hidden items-center justify-center gap-2 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                    <GraduationCap className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <span className="font-display text-xl font-bold">
                    CET Navigator
                  </span>
                </div>
                <CardTitle className="text-2xl font-display">
                  {mode === "login" ? "Login to Your Account" : mode === "register" ? "Create Your Account" : "Reset Your Password"}
                </CardTitle>
                <CardDescription>
                  {mode === "login"
                    ? "Enter your credentials to access your dashboard"
                    : mode === "register"
                      ? "Fill in your details to get started"
                      : "Enter your email and we'll send you a reset link"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!isSupabaseConfigured && (
                  <p className="mb-4 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    Accounts aren't available yet: the database isn't connected. You can still use the college predictor.
                  </p>
                )}
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {mode === "register" && (
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                          id="name"
                          name="name"
                          type="text"
                          placeholder="Enter your full name"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  {mode !== "forgot" && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
                        autoComplete={mode === "register" ? "new-password" : "current-password"}
                        minLength={8}
                        value={formData.password}
                        onChange={handleInputChange}
                        className="pl-10 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  )}

                  {isLogin && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-sm text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {error && (
                    <p role="alert" className="text-sm font-medium text-destructive">
                      {error}
                    </p>
                  )}
                  {notice && (
                    <p role="status" className="rounded-lg bg-primary/10 p-3 text-sm text-foreground">
                      {notice}
                    </p>
                  )}

                  <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {mode === "login" ? "Login" : mode === "register" ? "Create Account" : "Send Reset Link"}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <p className="text-muted-foreground text-sm">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
                    <button
                      type="button"
                      onClick={() => setMode(isLogin ? "register" : "login")}
                      className="text-primary font-semibold hover:underline"
                    >
                      {isLogin ? "Register" : "Login"}
                    </button>
                  </p>
                </div>

              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
