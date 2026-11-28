import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategoryPicker } from "@/components/predictor/CategoryPicker";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Brain,
  Building2,
  TrendingUp,
  Users,
  Shield,
  ArrowRight,
  Sparkles,
  BookOpen,
  Target,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: Brain,
    title: "AI-Powered Counselling",
    description: "Ask questions about option entry, rounds and documents. Answers use your own predicted options.",
  },
  {
    icon: Building2,
    title: "College Explorer",
    description: "Browse Karnataka engineering colleges with branch-wise closing ranks from KEA counselling.",
  },
  {
    icon: TrendingUp,
    title: "Smart Recommendations",
    description: "See safe, likely and reach options based on your rank, category, and preferred branches.",
  },
  {
    icon: Target,
    title: "Official Cutoff Data",
    description: "Predictions use KEA's published closing ranks, round by round, for every reservation category.",
  },
  {
    icon: BookOpen,
    title: "Counselling Guide",
    description: "Step-by-step walkthrough of the entire KCET counselling process from start to finish.",
  },
  {
    icon: Shield,
    title: "Your Data Stays Yours",
    description: "Your rank and shortlist are visible only to you. The predictor works without an account.",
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
    if (!Number.isInteger(r) || r < 1) {
      setRankError("Enter your KCET rank, e.g. 12450.");
      return;
    }
    navigate(`/predictor?rank=${r}&category=${encodeURIComponent(category)}`);
  }

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center gradient-hero overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 bg-accent/20 rounded-full blur-3xl animate-pulse-glow" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse-glow" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/20 mb-8">
                <Sparkles className="h-4 w-4 text-accent" />
                <span className="text-primary-foreground/90 text-sm font-medium">
                  Free KCET counselling companion
                </span>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-6 leading-tight"
            >
              Navigate Your KCET Journey{" "}
              <span className="text-gradient-accent">With Confidence</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg md:text-xl text-primary-foreground/80 mb-10 max-w-2xl mx-auto"
            >
              College predictions from official KEA closing ranks, an AI counsellor and a step-by-step
              counselling guide: everything you need to plan your engineering admission.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link to="/predictor">
                <Button variant="accent" size="xl" className="group">
                  Predict My Colleges
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button variant="heroOutline" size="xl">
                  Learn How CET Works
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <div className="w-6 h-10 rounded-full border-2 border-primary-foreground/30 flex items-start justify-center p-2">
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-primary-foreground/50"
            />
          </div>
        </motion.div>
      </section>

      {/* Quick predictor */}
      <section className="py-12 bg-background border-b">
        <div className="container mx-auto px-4">
          <form onSubmit={goPredict} className="max-w-3xl mx-auto grid gap-4 md:grid-cols-[1fr_2fr_auto] items-end" noValidate>
            <div className="space-y-2">
              <Label htmlFor="home-rank">Your KCET rank</Label>
              <Input id="home-rank" inputMode="numeric" value={rank} onChange={(e) => setRank(e.target.value)} placeholder="e.g. 12450" />
            </div>
            <CategoryPicker value={category} onChange={setCategory} idPrefix="home-cat" />
            <Button type="submit" variant="hero" size="lg">
              Find colleges
            </Button>
            {rankError && (
              <p role="alert" className="text-sm font-medium text-destructive md:col-span-3">
                {rankError}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need for KCET Success
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              From understanding the process to making final decisions, we've got you covered at every step.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card variant="feature" className="h-full">
                  <CardHeader>
                    <div className="h-12 w-12 rounded-xl gradient-primary flex items-center justify-center mb-4">
                      <feature.icon className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-primary">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto text-center"
          >
            <GraduationCap className="h-16 w-16 text-primary-foreground/80 mx-auto mb-6" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Ready to Start Your Journey?
            </h2>
            <p className="text-primary-foreground/80 text-lg mb-8">
              Create a free account to save your rank, build a shortlist for option entry,
              and get answers from the AI counsellor.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth?mode=register">
                <Button variant="accent" size="xl" className="group">
                  Register as Student
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link to="/colleges">
                <Button variant="heroOutline" size="xl">
                  <Building2 className="mr-2 h-5 w-5" />
                  Explore Colleges
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Testimonial/Trust Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <Users className="h-12 w-12 text-primary mx-auto mb-6" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Built for Students Across Karnataka
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
              Whether you're from a metro city or a rural area, CET Navigator gives everyone 
              equal access to the information they need to succeed.
            </p>
            <Link to="/about">
              <Button variant="outline" size="lg">
                Learn More About Us
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
