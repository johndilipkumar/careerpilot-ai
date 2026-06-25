"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowRight, 
  Sparkles, 
  BrainCircuit, 
  Target, 
  Briefcase, 
  ChevronDown, 
  LayoutDashboard,
  Code2,
  LineChart,
  Globe,
  Mail
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { useAuth } from "@/context/AuthContext";

export default function LandingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (user) {
      router.push("/dashboard");
    } else {
      router.push("/signup");
    }
  };

  const features = [
    {
      icon: <BrainCircuit className="w-6 h-6" />,
      title: "AI-Powered Skill Gap Analysis",
      description: "Our intelligence engine compares your current skills against millions of data points to identify exactly what you're missing for your target role."
    },
    {
      icon: <Target className="w-6 h-6" />,
      title: "Actionable Learning Plans",
      description: "Get hyper-personalized daily tasks, weekly goals, and monthly milestones structured to accelerate your career growth."
    },
    {
      icon: <Code2 className="w-6 h-6" />,
      title: "Portfolio Project Generation",
      description: "Stop building generic calculators. Generate realistic, production-grade project ideas tailored to prove the exact skills you need to learn."
    },
    {
      icon: <Briefcase className="w-6 h-6" />,
      title: "Targeted Interview Prep",
      description: "Practice with technical and behavioral questions generated specifically for the technologies and roles you are targeting."
    }
  ];

  const faqs = [
    {
      question: "How does CareerPilot AI generate its roadmaps?",
      answer: "We utilize advanced Gemini AI models to analyze your target role and current skill set. The AI generates highly specific, actionable learning paths based on current industry demands."
    },
    {
      question: "Is my data saved?",
      answer: "Yes, once you create an account, all your roadmaps, generated projects, and progress tracking are securely saved to your personal dashboard."
    },
    {
      question: "Can I generate multiple roadmaps?",
      answer: "Absolutely. You can generate unlimited roadmaps for different target roles as your career aspirations evolve."
    },
    {
      question: "Do I need to know how to code to use this?",
      answer: "No! CareerPilot AI is designed for anyone looking to structure their career progression, whether you are a junior developer, a seasoned engineer, or transitioning into tech."
    }
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-gray-200 font-sans selection:bg-white selection:text-black overflow-x-hidden">
      
      {/* Navbar */}
      <nav className="fixed top-0 w-full border-b border-white/10 bg-black/50 backdrop-blur-md z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-black" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">CareerPilot AI</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#dashboard" className="hover:text-white transition-colors">Dashboard</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">
              Log in
            </Link>
            <Link 
              href="/signup" 
              className="text-sm font-medium bg-white text-black px-5 py-2.5 rounded-full hover:bg-gray-200 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 px-6 max-w-7xl mx-auto flex flex-col items-center text-center z-10">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 blur-[120px] rounded-full pointer-events-none"></div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 mb-8"
        >
          <Sparkles className="w-4 h-4 text-gray-400" />
          <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">Powered by Gemini 1.5 Pro</span>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-7xl font-bold text-white tracking-tighter max-w-4xl leading-[1.1]"
        >
          Stop Guessing.<br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-200 to-gray-500">
            Start Executing.
          </span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 text-lg md:text-xl text-gray-400 max-w-2xl font-light"
        >
          Enter your dream role and current skills. Our AI will instantly architect a highly personalized, actionable roadmap to get you hired.
        </motion.p>

        {/* CTA Button */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-12 w-full max-w-sm flex justify-center"
        >
          <button 
            onClick={handleStart}
            className="flex items-center justify-center gap-2 bg-white text-black px-8 py-4 rounded-full font-bold hover:bg-gray-200 transition-colors w-full text-lg shadow-[0_0_40px_rgba(255,255,255,0.3)]"
          >
            Start Your Career Journey
            <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>
      </section>

      {/* AI Dashboard Preview (Abstract UI Mockup) */}
      <section id="dashboard" className="py-20 px-6 max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="relative rounded-3xl border border-white/10 bg-[#0a0a0a] p-2 md:p-4 shadow-2xl overflow-hidden"
        >
          {/* Top Bar */}
          <div className="flex items-center gap-2 mb-4 px-4 pt-2">
            <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
            <div className="ml-4 text-xs font-mono text-gray-500">app.careerpilot.ai/dashboard</div>
          </div>

          {/* Fake Dashboard Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Sidebar */}
            <div className="hidden md:flex flex-col gap-2 col-span-3 border-r border-white/5 pr-4">
              {[LayoutDashboard, Target, LineChart, Code2].map((Icon, i) => (
                <div key={i} className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-colors",
                  i === 0 ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"
                )}>
                  <Icon className="w-5 h-5" />
                  <div className="h-2 w-16 bg-current opacity-20 rounded-full"></div>
                </div>
              ))}
            </div>
            
            {/* Main Content */}
            <div className="col-span-1 md:col-span-9 space-y-4">
              <div className="flex justify-between items-end mb-6">
                <div>
                  <div className="h-6 w-48 bg-white text-transparent rounded-md mb-2">.</div>
                  <div className="h-4 w-96 bg-white/20 text-transparent rounded-md">.</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-6">
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mb-4">
                      {i === 1 ? <Target className="w-5 h-5 text-gray-300" /> : i === 2 ? <BrainCircuit className="w-5 h-5 text-gray-300" /> : <Briefcase className="w-5 h-5 text-gray-300" />}
                    </div>
                    <div className="h-4 w-24 bg-white/80 rounded-md mb-2"></div>
                    <div className="h-3 w-32 bg-white/20 rounded-md mb-4"></div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-white h-full" style={{ width: `${(i * 15 + 20) % 60 + 20}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mt-4">
                <div className="h-5 w-32 bg-white/80 rounded-md mb-6"></div>
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-black/50">
                      <div className="w-5 h-5 rounded-full border border-white/20"></div>
                      <div className="flex-1">
                        <div className="h-4 w-48 bg-white/60 rounded-md mb-1.5"></div>
                        <div className="h-3 w-24 bg-white/20 rounded-md"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          {/* Glass Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent pointer-events-none"></div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-4">Engineered for your success</h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">Everything you need to bridge the gap between where you are and where you want to be.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((feature, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="p-8 rounded-3xl bg-[#0a0a0a] border border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white mb-6">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
              <p className="text-gray-400 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 px-6 max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              className="border border-white/10 rounded-2xl bg-[#0a0a0a] overflow-hidden"
            >
              <button 
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
              >
                <span className="font-semibold text-white">{faq.question}</span>
                <ChevronDown className={cn(
                  "w-5 h-5 text-gray-500 transition-transform duration-300",
                  openFaq === idx ? "rotate-180" : ""
                )} />
              </button>
              <AnimatePresence>
                {openFaq === idx && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    <div className="px-6 pb-5 text-gray-400 leading-relaxed">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 max-w-5xl mx-auto">
        <div className="relative rounded-3xl overflow-hidden bg-white text-black px-8 py-20 text-center flex flex-col items-center">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6 relative z-10">Ready to accelerate your career?</h2>
          <p className="text-gray-600 text-lg max-w-xl mx-auto mb-10 relative z-10">
            Join thousands of professionals using AI to build exact roadmaps to their dream roles.
          </p>
          <Link 
            href="/signup" 
            className="relative z-10 bg-black text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
          >
            Start For Free
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050505] pt-16 pb-8 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 rounded bg-white flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-black" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">CareerPilot AI</span>
            </div>
            <p className="text-gray-500 text-sm max-w-sm">
              The intelligent career architect. Plan, execute, and land your dream role with precision AI guidance.
            </p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Product</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#dashboard" className="hover:text-white transition-colors">Dashboard Preview</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-4">Connect</h4>
            <div className="flex gap-4">
              <a href="#" className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 transition-all">
                <Mail className="w-4 h-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 transition-all">
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-600 text-sm">© {new Date().getFullYear()} CareerPilot AI. All rights reserved.</p>
          <div className="flex gap-6 text-sm text-gray-600">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
