import { motion } from "framer-motion";
import { 
  Target, 
  Eye, 
  Heart, 
  Users, 
  Linkedin, 
  Github,
  Mail,
  GraduationCap,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const values = [
  {
    icon: Target,
    title: "Our Mission",
    description:
      "To democratize access to quality counselling guidance for every KCET aspirant in Karnataka, regardless of their background or location.",
  },
  {
    icon: Eye,
    title: "Our Vision",
    description:
      "A future where every student makes informed, confident decisions about their engineering career with the help of technology and data.",
  },
  {
    icon: Heart,
    title: "Our Values",
    description:
      "Transparency, accuracy, accessibility, and student-first approach. We believe every student deserves equal opportunity to succeed.",
  },
];

const team = [
  {
    name: "Adarsh Hegde",
    role: "Founder & Developer",
    description: "Passionate about education technology and making quality guidance accessible to all students.",
    linkedin: "https://linkedin.com/in/adarsh-hegde",
  },
];

const About = () => {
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
              About CET Navigator
            </h1>
            <p className="text-primary-foreground/80 text-lg">
              Built by students, for students. We understand the stress of KCET counselling 
              because we've been there ourselves.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
              className="text-center mb-16"
            >
              <GraduationCap className="h-12 w-12 text-primary mx-auto mb-4" />
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-6">
                Our Story
              </h2>
              <div className="text-muted-foreground text-lg space-y-4 text-left">
                <p>
                  Every year, thousands of students in Karnataka appear for the Common Entrance Test (KCET), 
                  hoping to secure a seat in their dream engineering college. But the journey from exam day to 
                  admission day is filled with confusion, uncertainty, and stress.
                </p>
                <p>
                  Students—especially those from rural areas—often lack access to proper guidance. They struggle 
                  to understand cutoffs, make sense of counselling rounds, and choose the right colleges. 
                  Manual option entry is error-prone, and there's no intelligent system to help them make 
                  data-driven decisions.
                </p>
                <p>
                  <strong className="text-foreground">CET Navigator was born from this challenge.</strong> We built 
                  a platform that combines AI-powered recommendations, real-time cutoff data, and comprehensive 
                  college information—all in one place. Our goal is simple: give every student the tools they 
                  need to make the best decision for their future.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card variant="feature" className="h-full text-center">
                  <CardHeader>
                    <div className="h-14 w-14 rounded-xl gradient-primary flex items-center justify-center mx-auto mb-4">
                      <value.icon className="h-7 w-7 text-primary-foreground" />
                    </div>
                    <CardTitle className="text-xl">{value.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base">
                      {value.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <Users className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Meet the Team
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              The people behind CET Navigator who are passionate about helping students succeed.
            </p>
          </motion.div>

          <div className="max-w-md mx-auto">
            {team.map((member, index) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card variant="elevated" className="text-center">
                  <CardHeader>
                    <div className="h-24 w-24 rounded-full gradient-primary flex items-center justify-center mx-auto mb-4">
                      <span className="text-primary-foreground text-3xl font-bold">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <CardTitle className="text-xl">{member.name}</CardTitle>
                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                      {member.role}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription className="text-base">
                      {member.description}
                    </CardDescription>
                    <div className="flex justify-center gap-3">
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="icon">
                          <Linkedin className="h-5 w-5" />
                        </Button>
                      </a>
                      <Button variant="outline" size="icon">
                        <Github className="h-5 w-5" />
                      </Button>
                      <Button variant="outline" size="icon">
                        <Mail className="h-5 w-5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-20 gradient-primary">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <Mail className="h-16 w-16 text-primary-foreground/80 mx-auto mb-6" />
            <h2 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Get in Touch
            </h2>
            <p className="text-primary-foreground/80 text-lg mb-8 max-w-2xl mx-auto">
              Have questions, suggestions, or feedback? We'd love to hear from you. 
              Reach out and let's make CET Navigator even better together.
            </p>
            <Button variant="accent" size="xl">
              <Mail className="mr-2 h-5 w-5" />
              Contact Us
            </Button>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default About;
