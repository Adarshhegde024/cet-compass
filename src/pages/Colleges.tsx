import { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  MapPin,
  GraduationCap,
  TrendingUp,
  ExternalLink,
  Search,
  Filter,
  Star,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

// Sample college data - will be replaced with real data from database
const colleges = [
  {
    id: 1,
    name: "R.V. College of Engineering",
    location: "Bengaluru",
    type: "Private",
    branches: ["CSE", "ECE", "ME", "Civil", "ISE"],
    highestPackage: "₹1.2 Cr",
    avgPackage: "₹12 LPA",
    cutoffRange: "100-2000",
    rating: 4.8,
    website: "https://rvce.edu.in",
  },
  {
    id: 2,
    name: "BMS College of Engineering",
    location: "Bengaluru",
    type: "Private",
    branches: ["CSE", "ECE", "ME", "Civil", "ISE", "EEE"],
    highestPackage: "₹85 LPA",
    avgPackage: "₹10 LPA",
    cutoffRange: "200-3000",
    rating: 4.7,
    website: "https://bmsce.ac.in",
  },
  {
    id: 3,
    name: "PES University",
    location: "Bengaluru",
    type: "Private",
    branches: ["CSE", "ECE", "ME", "EEE", "Biotech"],
    highestPackage: "₹1 Cr",
    avgPackage: "₹14 LPA",
    cutoffRange: "50-1500",
    rating: 4.6,
    website: "https://pes.edu",
  },
  {
    id: 4,
    name: "MSRIT",
    location: "Bengaluru",
    type: "Private",
    branches: ["CSE", "ECE", "ME", "Civil", "ISE", "EEE"],
    highestPackage: "₹60 LPA",
    avgPackage: "₹9 LPA",
    cutoffRange: "500-5000",
    rating: 4.5,
    website: "https://msrit.edu",
  },
  {
    id: 5,
    name: "NIE Mysore",
    location: "Mysuru",
    type: "Government",
    branches: ["CSE", "ECE", "ME", "Civil", "EEE"],
    highestPackage: "₹45 LPA",
    avgPackage: "₹7 LPA",
    cutoffRange: "1000-8000",
    rating: 4.4,
    website: "https://nie.ac.in",
  },
  {
    id: 6,
    name: "UVCE Bangalore",
    location: "Bengaluru",
    type: "Government",
    branches: ["CSE", "ECE", "ME", "Civil", "EEE", "Arch"],
    highestPackage: "₹50 LPA",
    avgPackage: "₹6 LPA",
    cutoffRange: "800-10000",
    rating: 4.3,
    website: "https://uvce.ac.in",
  },
];

const Colleges = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const filteredColleges = colleges.filter((college) => {
    const matchesSearch = college.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      college.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !selectedType || college.type === selectedType;
    return matchesSearch && matchesType;
  });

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
              Explore Engineering Colleges
            </h1>
            <p className="text-primary-foreground/80 text-lg mb-8">
              Discover all engineering colleges in Karnataka with detailed information, 
              cutoffs, and placement statistics.
            </p>
            
            {/* Search Bar */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search colleges by name or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-14 text-lg bg-card/90 backdrop-blur-sm border-0 shadow-lg"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 bg-background border-b sticky top-16 z-40">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-4 overflow-x-auto pb-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Filter className="h-4 w-4" />
              <span className="text-sm font-medium">Filter:</span>
            </div>
            <Button
              variant={selectedType === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedType(null)}
            >
              All
            </Button>
            <Button
              variant={selectedType === "Government" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedType("Government")}
            >
              Government
            </Button>
            <Button
              variant={selectedType === "Private" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedType("Private")}
            >
              Private
            </Button>
          </div>
        </div>
      </section>

      {/* College Grid */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <p className="text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{filteredColleges.length}</span> colleges
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredColleges.map((college, index) => (
              <motion.div
                key={college.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
              >
                <Card variant="feature" className="h-full flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <CardTitle className="text-lg leading-tight mb-2">
                          {college.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                          <MapPin className="h-4 w-4" />
                          {college.location}
                        </div>
                      </div>
                      <Badge variant={college.type === "Government" ? "default" : "secondary"}>
                        {college.type}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    {/* Branches */}
                    <div className="mb-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <GraduationCap className="h-4 w-4" />
                        Branches
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {college.branches.slice(0, 4).map((branch) => (
                          <span
                            key={branch}
                            className="px-2 py-0.5 bg-muted text-muted-foreground text-xs rounded-md"
                          >
                            {branch}
                          </span>
                        ))}
                        {college.branches.length > 4 && (
                          <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-md">
                            +{college.branches.length - 4}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                          <TrendingUp className="h-3 w-3" />
                          Highest Package
                        </div>
                        <div className="font-semibold text-success text-sm">
                          {college.highestPackage}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                          <TrendingUp className="h-3 w-3" />
                          Avg Package
                        </div>
                        <div className="font-semibold text-foreground text-sm">
                          {college.avgPackage}
                        </div>
                      </div>
                    </div>

                    {/* Cutoff & Rating */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-sm">
                        <span className="text-muted-foreground">Cutoff Range: </span>
                        <span className="font-medium text-foreground">{college.cutoffRange}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-accent text-accent" />
                        <span className="font-semibold text-sm">{college.rating}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-auto pt-4 border-t">
                      <a
                        href={college.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full"
                      >
                        <Button variant="outline" size="sm" className="w-full">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Visit Website
                        </Button>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Empty State */}
          {filteredColleges.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Building2 className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-display text-xl font-bold text-foreground mb-2">
                No colleges found
              </h3>
              <p className="text-muted-foreground">
                Try adjusting your search or filters
              </p>
            </motion.div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-4">
              Need Personalized Recommendations?
            </h2>
            <p className="text-muted-foreground text-lg mb-6 max-w-2xl mx-auto">
              Register and get AI-powered college suggestions based on your rank, category, and preferences.
            </p>
            <Button variant="hero" size="lg">
              Get Smart Recommendations
            </Button>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default Colleges;
