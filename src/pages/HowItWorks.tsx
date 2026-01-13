import { motion } from "framer-motion";
import {
  ClipboardList,
  FileCheck,
  Users,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Target,
  Award,
  Building2,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const processSteps = [
  {
    number: "01",
    title: "KCET Examination",
    icon: ClipboardList,
    description:
      "The Karnataka Common Entrance Test (KCET) is conducted by KEA for admission to engineering, medical, and other courses. It tests Physics, Chemistry, Mathematics/Biology.",
    details: [
      "Usually held in April-May each year",
      "Objective type questions",
      "Results declared within 30 days",
      "Rank assigned based on total score + 12th marks",
    ],
  },
  {
    number: "02",
    title: "Document Verification",
    icon: FileCheck,
    description:
      "After results, students must verify their documents at designated help centers. This confirms your eligibility, category, and rank validity.",
    details: [
      "SSLC and PUC marks cards required",
      "Category/income certificates if applicable",
      "Original documents must be shown",
      "Verification is mandatory for counselling",
    ],
  },
  {
    number: "03",
    title: "Online Option Entry",
    icon: Target,
    description:
      "Students log into the KEA portal and select colleges + branches in order of preference. Choose wisely—your seat depends on this list!",
    details: [
      "Can select up to 200+ options",
      "Priority order matters greatly",
      "Can modify until deadline",
      "Use CET Navigator for smart suggestions!",
    ],
  },
  {
    number: "04",
    title: "Seat Allotment Rounds",
    icon: Award,
    description:
      "KEA processes all options and allots seats based on rank, category, and availability. Multiple rounds ensure maximum seat fill.",
    details: [
      "Round 1: Initial allotment based on choices",
      "Round 2: For remaining seats + upgrades",
      "Round 3: Final round with spot admissions",
      "Must pay fees to confirm each round",
    ],
  },
];

const rounds = [
  {
    round: "Round 1",
    title: "First Allotment",
    description:
      "Based on your rank and option entry, you'll receive your first allotted college. You can accept, reject, or upgrade in subsequent rounds.",
    action: "Accept or wait for Round 2 upgrade",
    color: "bg-primary",
  },
  {
    round: "Round 2",
    title: "Second Allotment",
    description:
      "If you weren't satisfied with Round 1 or want a better option, Round 2 offers another chance. Previously allotted students can also participate.",
    action: "Confirm or attempt Round 3",
    color: "bg-accent",
  },
  {
    round: "Round 3",
    title: "Final Round",
    description:
      "The last general round before spot admission. This is your final chance to get a seat through the regular counselling process.",
    action: "Confirm seat or try spot admission",
    color: "bg-success",
  },
];

const tips = [
  "Research all colleges before option entry—don't just go by name",
  "Include safe options even if your rank is good",
  "Consider location, placements, and infrastructure",
  "Use CET Navigator's AI recommendations for data-driven choices",
  "Keep all documents ready before verification starts",
  "Pay fees on time—delays can cancel your allotment",
];

const HowItWorks = () => {
  return (
    <Layout>
      {/* Hero */}
      <section className="pt-24 pb-16 gradient-hero">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto text-center"
          >
            <h1 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-6">
              How KCET Counselling Works
            </h1>
            <p className="text-primary-foreground/80 text-lg">
              A complete step-by-step guide to understanding the Karnataka CET counselling process, 
              from exam day to your first day in college.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Process Steps */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              The Complete Process
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              From taking the exam to getting your seat—here's everything that happens in between.
            </p>
          </motion.div>

          <div className="space-y-8">
            {processSteps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card variant="elevated" className="overflow-hidden">
                  <div className="flex flex-col lg:flex-row">
                    <div className="lg:w-1/3 gradient-primary p-8 flex flex-col justify-center">
                      <div className="text-primary-foreground/50 font-display text-6xl font-bold mb-4">
                        {step.number}
                      </div>
                      <div className="flex items-center gap-3 mb-2">
                        <step.icon className="h-6 w-6 text-primary-foreground" />
                        <h3 className="font-display text-2xl font-bold text-primary-foreground">
                          {step.title}
                        </h3>
                      </div>
                    </div>
                    <div className="lg:w-2/3 p-8">
                      <p className="text-foreground text-lg mb-6">{step.description}</p>
                      <ul className="space-y-3">
                        {step.details.map((detail, i) => (
                          <li key={i} className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground">{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Rounds Explanation */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <Calendar className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Understanding the Rounds
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              KCET counselling happens in multiple rounds to ensure maximum students get their preferred seats.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {rounds.map((round, index) => (
              <motion.div
                key={round.round}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card variant="feature" className="h-full">
                  <CardHeader>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-primary-foreground text-sm font-semibold ${round.color} w-fit`}>
                      {round.round}
                    </div>
                    <CardTitle className="text-xl mt-3">{round.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription className="text-base">
                      {round.description}
                    </CardDescription>
                    <div className="flex items-center gap-2 text-primary text-sm font-medium">
                      <ArrowRight className="h-4 w-4" />
                      {round.action}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tips Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto"
          >
            <div className="text-center mb-12">
              <AlertCircle className="h-12 w-12 text-accent mx-auto mb-4" />
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
                Pro Tips for Success
              </h2>
              <p className="text-muted-foreground text-lg">
                Make the most of your KCET counselling with these expert tips.
              </p>
            </div>

            <Card variant="elevated">
              <CardContent className="p-8">
                <ul className="space-y-4">
                  {tips.map((tip, index) => (
                    <motion.li
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      viewport={{ once: true }}
                      className="flex items-start gap-3"
                    >
                      <div className="h-6 w-6 rounded-full gradient-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-accent-foreground text-xs font-bold">{index + 1}</span>
                      </div>
                      <span className="text-foreground">{tip}</span>
                    </motion.li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 gradient-primary">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <Building2 className="h-16 w-16 text-primary-foreground/80 mx-auto mb-6" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Ready to Explore Colleges?
            </h2>
            <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
              Now that you understand the process, explore all engineering colleges in Karnataka 
              and find the perfect fit for your career.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/colleges">
                <Button variant="accent" size="xl">
                  Explore Colleges
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/auth?mode=register">
                <Button variant="heroOutline" size="xl">
                  Register for Free
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default HowItWorks;
