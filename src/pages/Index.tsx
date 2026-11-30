import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Brain,
  Building2,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  BookOpen,
  Target,
  CheckCircle2,
  HelpCircle,
  MapPin,
  Layers,
  Zap,
  Award,
  ChevronRight,
  Search,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CategoryPicker } from "@/components/predictor/CategoryPicker";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const SAMPLE_RANKS = ["5,000", "12,500", "25,000", "45,000"];

const STATS = [
  { value: "229", label: "Colleges", desc: "Across Karnataka" },
  { value: "118", label: "Branches", desc: "Engineering streams" },
  { value: "44,400+", label: "Closing Ranks", desc: "Official KEA 2025 data" },
  { value: "3 Rounds", label: "Cutoffs", desc: "R1, R2, and R3" },
];

const FEATURES = [
  {
    icon: Target,
    title: "Safe, Likely & Reach Predictions",
    description:
      "Clear three-tier matching based on mathematical margins: safe (<=85%), likely (<=100%), and reach (+15%) closing ranks.",
    color: "from-blue-500/10 to-indigo-500/10 text-primary",
  },
  {
    icon: Brain,
    title: "AI-Powered KCET Counsellor",
    description:
      "Chat with an intelligent assistant grounded in your own predicted colleges. Ask about documents, choice rounds, and fees.",
    color: "from-purple-500/10 to-pink-500/10 text-purple-600 dark:text-purple-400",
  },
  {
    icon: Building2,
    title: "229 Karnataka College Explorer",
    description:
      "Browse Government, Aided, Autonomous, and Private engineering colleges with branch-wise closing ranks and official KEA college codes.",
    color: "from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    icon: Layers,
    title: "All 20+ Reservation Categories",
    description:
      "Handles full KEA category hierarchy (GM, 1, 2A, 2B, 3A, 3B, SC, ST) with General, Kannada Medium, Rural, and HK quotas.",
    color: "from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: BookOpen,
    title: "Complete Counselling Walkthrough",
    description:
      "Step-by-step guidance on document verification, online option entry rules, seat allotment rounds, and Choice 1/2/3/4 actions.",
    color: "from-sky-500/10 to-cyan-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    icon: ShieldCheck,
    title: "Student-First & 100% Free",
    description:
      "No coaching institute ads, no paywalls, and no phone numbers required to see cutoffs. Built by students, for students.",
    color: "from-rose-500/10 to-red-500/10 text-rose-600 dark:text-rose-400",
  },
];

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Enter Rank & Reservation",
    desc: "Input your KCET engineering rank and reservation category (including Kannada Medium, Rural or Hyderabad-Karnataka).",
  },
  {
    step: "02",
    title: "Review 3-Tier Match",
    desc: "See colleges categorized into Safe, Likely, and Reach based on official Round 1, 2, and 3 closing ranks.",
  },
  {
    step: "03",
    title: "Clarify with AI Counsellor",
    desc: "Get instant, verified answers to questions about verification, fees, upgrading in Round 2, and branch comparisons.",
  },
  {
    step: "04",
    title: "Build Option Entry List",
    desc: "Shortlist target college-branch combinations and order them properly before filling the official KEA portal.",
  },
];

// Counts from the KEA 2025 data in Supabase (colleges.city).
const POPULAR_HUBS = [
  { name: "Bengaluru", city: "Bengaluru", count: "88 Colleges" },
  { name: "Mysuru", city: "Mysuru", count: "18 Colleges" },
  { name: "Belagavi", city: "Belagavi", count: "12 Colleges" },
  { name: "Mangaluru", city: "Mangaluru", count: "11 Colleges" },
  { name: "Kalaburagi", city: "Kalaburagi", count: "8 Colleges" },
];

const POPULAR_BRANCHES = [
  { name: "Computer Science", code: "CS" },
  { name: "Artificial Intelligence", code: "AI" },
  { name: "Information Science", code: "ISE" },
  { name: "Electronics & Communication", code: "ECE" },
  { name: "Mechanical Engineering", code: "ME" },
];

const FAQS = [
  {
    q: "Is CET Navigator completely free to use?",
    a: "Yes, 100% free. You can predict colleges, explore institutions, and read counselling guides without paying any fee or submitting your phone number.",
  },
  {
    q: "Which data does the predictor use?",
    a: "It uses official Karnataka Examination Authority (KEA) UGCET 2025 engineering closing ranks across Round 1, Round 2, and Round 3 for all 229 engineering institutions.",
  },
  {
    q: "What is the difference between Safe, Likely, and Reach?",
    a: "Safe options are colleges where your rank is well inside last year's closing rank (<=85%). Likely options are within last year's cutoff (<=100%). Reach options are slightly beyond (+15%), which may open up if seat matrix or student preferences shift.",
  },
  {
    q: "How does category quota matching work?",
    a: "If you have a special reservation (for example, 2A Rural), the predictor checks all categories you are eligible for: your specific category (2AR), your general category (2AG), GM with Rural quota (GMR), and pure General Merit (GM). It selects the most favorable closing rank for each option.",
  },
  {
    q: "Can I save my shortlist for actual KEA option entry?",
    a: "Yes! By creating a free student account, you can bookmark colleges and branches directly to your dashboard to organize your preferences before option entry begins.",
  },
];

const Index = () => {
  const navigate = useNavigate();
  const [rank, setRank] = useState("");
  const [category, setCategory] = useState("GM");
  const [rankError, setRankError] = useState<string | null>(null);

  function goPredict(e: React.FormEvent) {
    e.preventDefault();
    const r = Number(rank.replace(/,/g, ""));
    if (!Number.isInteger(r) || r < 1 || r > 500000) {
      setRankError("Enter your KCET rank (e.g. 12450)");
      return;
    }
    setRankError(null);
    navigate(`/predictor?rank=${r}&category=${encodeURIComponent(category)}`);
  }

  function applySampleRank(sample: string) {
    setRank(sample);
    setRankError(null);
  }

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden bg-gradient-to-b from-primary/5 via-background to-background border-b border-border/40">
        {/* Soft ambient background orbs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-accent/15 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-10 w-72 h-72 bg-primary/15 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Heading & Value Proposition */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7 text-center lg:text-left space-y-6"
            >
              {/* Trust Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs md:text-sm font-medium">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Official KEA UGCET 2025 Data · Free Counselling Companion
              </div>

              {/* Main Headline */}
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-[1.15]">
                Plan Your KCET Admissions with{" "}
                <span className="bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                  Clarity & Confidence
                </span>
              </h1>

              {/* Friendly Subtitle */}
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Skip the confusion of 200-page cutoff PDFs. Predict realistic engineering colleges for your rank,
                explore 229 Karnataka campuses, and get answers from an AI counsellor built for students.
              </p>

              {/* Core Key Benefits */}
              <div className="grid sm:grid-cols-2 gap-3 pt-2 text-left">
                <div className="flex items-center gap-2 text-sm text-foreground/90 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Safe, Likely & Reach recommendations</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground/90 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>All reservation categories (G/K/R/H)</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground/90 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>AI counsellor for verification & option entry</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground/90 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>100% Free · No mobile number required</span>
                </div>
              </div>

              {/* CTA Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-center lg:justify-start">
                <Link to="/predictor">
                  <Button size="xl" className="w-full sm:w-auto shadow-md hover:shadow-lg transition-all group">
                    Explore College Predictor
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link to="/how-it-works">
                  <Button variant="outline" size="xl" className="w-full sm:w-auto border-border hover:bg-muted">
                    How KCET Counselling Works
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Right Column: Hero Interactive Predictor Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="lg:col-span-5"
            >
              <Card className="border-border/80 shadow-xl bg-card/90 backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-accent to-emerald-500" />
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="font-semibold text-xs text-primary bg-primary/10">
                      <Zap className="h-3.5 w-3.5 mr-1" /> Quick Matcher
                    </Badge>
                    <span className="text-xs text-muted-foreground">Round 1, 2 & 3 Data</span>
                  </div>
                  <CardTitle className="font-display text-xl pt-2">Check Your College Chances</CardTitle>
                  <CardDescription className="text-sm">
                    Enter your rank to see matching colleges in 2 seconds:
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={goPredict} className="space-y-4" noValidate>
                    {/* Rank Input */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="hero-rank" className="text-sm font-semibold">
                          KCET Engineering Rank
                        </Label>
                        <span className="text-xs text-muted-foreground">e.g. 14,250</span>
                      </div>
                      <Input
                        id="hero-rank"
                        inputMode="numeric"
                        value={rank}
                        onChange={(e) => {
                          setRank(e.target.value);
                          if (rankError) setRankError(null);
                        }}
                        placeholder="Enter rank (e.g. 15000)"
                        className="h-12 text-base font-medium"
                      />
                      {/* Sample Rank Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-xs text-muted-foreground mr-1">Quick try:</span>
                        {SAMPLE_RANKS.map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => applySampleRank(sample)}
                            className="text-xs px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground hover:bg-primary/10 hover:text-primary transition-colors font-medium border border-border/50"
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Category Selection */}
                    <div className="space-y-1.5">
                      <Label htmlFor="hero-cat" className="text-sm font-semibold">
                        Reservation Category
                      </Label>
                      <CategoryPicker value={category} onChange={setCategory} idPrefix="hero-cat" />
                      <p className="text-xs text-muted-foreground">
                        Includes General, Kannada Medium (K), Rural (R), and HK quota.
                      </p>
                    </div>

                    {/* Rank Error Notice */}
                    {rankError && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-xs font-semibold text-destructive bg-destructive/10 p-2 rounded-md"
                      >
                        {rankError}
                      </motion.p>
                    )}

                    {/* Submit Button */}
                    <Button type="submit" size="lg" className="w-full text-base font-semibold group shadow-md">
                      Find Matching Colleges
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>

                    <p className="text-center text-xs text-muted-foreground">
                      Free forever · Instant results · Safe & private
                    </p>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Verified Metrics Counter Strip */}
      <section className="py-8 bg-muted/40 border-b border-border/40">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="space-y-1"
              >
                <div className="font-display text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                  {stat.value}
                </div>
                <div className="text-sm font-semibold text-primary">{stat.label}</div>
                <div className="text-xs text-muted-foreground">{stat.desc}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Prediction Tier System Explanation */}
      <section className="py-16 md:py-24 bg-background border-b border-border/40">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
            <Badge variant="outline" className="border-primary/30 text-primary">
              Clear & Realistic
            </Badge>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              How the 3-Tier Predictor Works
            </h2>
            <p className="text-muted-foreground text-base md:text-lg">
              KCET cutoffs shift slightly every year. Instead of guessing, we group your chances into 3 clear
              decision tiers so you can build a balanced option entry list.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Safe Tier */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-6 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wide">
                  Safe Tier · High Chance
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">Rank &le; 85% of Cutoff</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your rank is well inside last year's closing rank. These are your strongest backup
                  options for Round 1 and Round 2, though cutoffs can still shift from year to year.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                Example: Your rank 12,000 for a branch that closed at 16,500.
              </div>
            </motion.div>

            {/* Likely Tier */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-primary/30 bg-primary/5 p-6 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-bold uppercase tracking-wide">
                  Likely Tier · Competitive Match
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">Rank &le; 100% of Cutoff</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your rank is within the historical closing cutoff. Strong likelihood of seat allotment across
                  early counselling rounds.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-primary/20 text-xs text-primary font-medium">
                Example: Your rank 12,000 for a branch that closed at 12,800.
              </div>
            </motion.div>

            {/* Reach Tier */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 p-6 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wide">
                  Reach Tier · Ambitious Options
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">Up to 15% Past Cutoff</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Colleges just outside last year's cutoff line. Worth listing at the top of your option entry in case
                  cutoffs expand or seats increase.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 font-medium">
                Example: Your rank 12,000 for a branch that closed at 10,800.
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4-Step Student Roadmap */}
      <section className="py-16 md:py-24 bg-muted/20 border-b border-border/40">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              Your 4-Step Path from Exam to Admission
            </h2>
            <p className="text-muted-foreground text-base">
              A stress-free roadmap designed to help you prepare before KEA opens the option entry portal.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((step, index) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="relative bg-card rounded-xl border border-border p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="font-display text-3xl font-extrabold text-primary/30 mb-2">{step.step}</div>
                <h3 className="font-display text-lg font-bold text-foreground mb-2">{step.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link to="/how-it-works">
              <Button variant="outline" className="font-medium group">
                Read Detailed Counselling Guide
                <ChevronRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Comprehensive Features Section */}
      <section className="py-16 md:py-24 bg-background border-b border-border/40">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
              Built Specifically for Karnataka Students
            </h2>
            <p className="text-muted-foreground text-base md:text-lg">
              Everything required to evaluate college cutoffs, explore campus options, and plan option priorities.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.08 }}
                  whileHover={{ y: -4 }}
                  className="bg-card rounded-2xl border border-border/70 p-6 shadow-sm hover:border-primary/40 hover:shadow-md transition-all space-y-4"
                >
                  <div
                    className={`h-12 w-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular Engineering Hubs & Branches Quick Filters */}
      <section className="py-14 bg-muted/30 border-b border-border/40">
        <div className="container mx-auto px-4 max-w-6xl space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-foreground">Popular Engineering Cities</h3>
              <p className="text-sm text-muted-foreground">Explore colleges in key educational districts</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {POPULAR_HUBS.map((hub) => (
                <Link key={hub.name} to={`/colleges?city=${encodeURIComponent(hub.city)}`}>
                  <Badge
                    variant="secondary"
                    className="px-3 py-1.5 text-xs hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                  >
                    <MapPin className="h-3 w-3 mr-1" />
                    {hub.name} ({hub.count})
                  </Badge>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-border/40">
            <div>
              <h3 className="font-display text-xl font-bold text-foreground">Top In-Demand Branches</h3>
              <p className="text-sm text-muted-foreground">Jump directly to branch-wise predictions</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {POPULAR_BRANCHES.map((b) => (
                <Link key={b.code} to={`/predictor?branches=${encodeURIComponent(b.code)}`}>
                  <Badge
                    variant="outline"
                    className="px-3 py-1.5 text-xs hover:border-primary hover:text-primary transition-colors cursor-pointer"
                  >
                    {b.name} ({b.code})
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-16 md:py-24 bg-background border-b border-border/40">
        <div className="container mx-auto px-4 max-w-4xl space-y-10">
          <div className="text-center space-y-3">
            <Badge variant="outline" className="border-primary/30 text-primary">
              <HelpCircle className="h-3 w-3 mr-1" /> Answers to Student Doubts
            </Badge>
            <h2 className="font-display text-3xl font-bold text-foreground">Frequently Asked Questions</h2>
            <p className="text-muted-foreground text-sm md:text-base">
              Common questions students and parents ask during KCET counselling preparation.
            </p>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-3">
            {FAQS.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="border border-border/80 rounded-xl px-4 py-1 data-[state=open]:border-primary/40 bg-card"
              >
                <AccordionTrigger className="text-left font-display font-semibold text-base py-3 hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pt-1 pb-3">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Reassuring Community CTA Banner */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <div className="container mx-auto px-4 max-w-4xl text-center space-y-6">
          <div className="inline-flex h-12 w-12 rounded-xl bg-primary/10 text-primary items-center justify-center">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
            Ready to Discover Your Engineering College Options?
          </h2>
          <p className="text-base md:text-lg text-muted-foreground max-w-xl mx-auto">
            Take 30 seconds to enter your rank and category. See exactly where you stand before option entry opens.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
            <Link to="/predictor">
              <Button size="xl" className="shadow-lg group">
                Open College Predictor
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link to="/colleges">
              <Button variant="outline" size="xl">
                Browse All 229 Colleges
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
