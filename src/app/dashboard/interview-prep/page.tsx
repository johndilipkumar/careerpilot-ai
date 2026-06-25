/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { MessageSquare, Search, BookOpen, Lightbulb, ChevronDown, ChevronRight, Bookmark, AlertCircle, Link as LinkIcon, HelpCircle } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import Link from "next/link";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function InterviewPrepPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [prepDoc, setPrepDoc] = useState<any | null>(null);
  const [roadmapDoc, setRoadmapDoc] = useState<any | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [filterDifficulty, setFilterDifficulty] = useState("All");

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "interviewPrep"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    
    // Also fetch latest roadmap for generating missing interviews
    const rq = query(collection(db, "roadmaps"), where("userId", "==", user.uid), orderBy("createdAt", "desc"));
    getDocs(rq).then(rsnap => {
      if (!rsnap.empty) setRoadmapDoc({ id: rsnap.docs[0].id, ...rsnap.docs[0].data() });
    });

    getDocs(q).then((snapshot) => {
      if (!snapshot.empty) {
        setPrepDoc({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      }
      setLoading(false);
    }).catch((error) => {
      console.error("Error fetching interview prep data:", error);
      setLoading(false);
    });
  }, [user]);

  const toggleQuestion = (id: string) => {
    setExpandedQuestions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[80vh] items-center justify-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-4 border-t-blue-600 border-blue-200 animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Loading your comprehensive interview prep...</p>
        </div>
      </div>
    );
  }


  const handleGenerateInterview = async () => {
    if (!user || !roadmapDoc) return;
    setIsGenerating(true);
    try {
      const basePayload = {
        userId: user.uid,
        sessionId: roadmapDoc.sessionId || roadmapDoc.id,
        targetRole: roadmapDoc.targetRole,
        experienceLevel: roadmapDoc.experienceLevel,
        currentSkills: roadmapDoc.currentSkills,
      };

      await Promise.all([
        fetch("/api/generate-interview-technical", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(basePayload)
        }),
        fetch("/api/generate-interview-behavioral", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(basePayload)
        })
      ]);

      // Reload
      window.location.reload();
    } catch (e) {
      console.error(e);
      alert("Failed to generate.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (!prepDoc || !prepDoc.data || !prepDoc.data.questions || prepDoc.data.questions.length === 0) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center py-16 bg-white shadow-sm rounded-xl border border-gray-100 flex flex-col items-center justify-center h-full">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 mb-4">
            <MessageSquare className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="mt-2 text-xl font-bold text-gray-900">Interview questions can be generated later.</h3>
          <p className="mt-2 text-gray-500 max-w-md mx-auto mb-6">
            Your interview questions are pending or were not generated.
          </p>
          {roadmapDoc ? (
            <button
              onClick={handleGenerateInterview}
              disabled={isGenerating}
              className="inline-flex items-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Sparkles className="-ml-1 mr-2 h-5 w-5" />
              {isGenerating ? "Generating..." : "Generate Interview Questions"}
            </button>
          ) : (
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              <Sparkles className="-ml-1 mr-2 h-5 w-5" />
              Generate Roadmap
            </Link>
          )}
        </div>
      </div>
    );
  }

  const allQuestions = prepDoc.data.questions || [];
  
  // Extract unique categories
  const categories = ["All", ...Array.from(new Set(allQuestions.map((q: any) => q.category))).sort() as string[]];

  const filteredQuestions = allQuestions.filter((q: any) => {
    const matchesSearch = q.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (q.expectedAnswer && q.expectedAnswer.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = activeCategory === "All" || q.category === activeCategory;
    const matchesDifficulty = filterDifficulty === "All" || q.difficulty === filterDifficulty;
    
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center">
            <MessageSquare className="w-8 h-8 mr-3 text-blue-600" />
            Interview Preparation
          </h1>
          <p className="mt-2 text-gray-600 text-lg">
            Master your interviews for the <span className="font-semibold text-blue-600">{prepDoc.targetRole}</span> role.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search questions..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 w-full sm:w-64"
            />
          </div>
          <select 
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
          >
            <option value="All">All Levels</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
            <option value="Expert">Expert</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((cat, idx) => (
          <button
            key={idx}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-semibold transition-colors",
              activeCategory === cat 
                ? "bg-blue-600 text-white shadow-md" 
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="bg-white shadow-sm rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h3 className="text-lg font-bold text-gray-900">
            {activeCategory === "All" ? "All Questions" : `${activeCategory} Questions`}
          </h3>
          <span className="bg-white px-3 py-1 rounded-full text-xs font-bold text-blue-600 border border-blue-100 shadow-sm">
            {filteredQuestions.length} Results
          </span>
        </div>

        <div className="divide-y divide-gray-100">
          {filteredQuestions.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No questions match your search criteria.</div>
          ) : (
            filteredQuestions.map((q: any, idx: number) => {
              const id = `q-${idx}`;
              const isExpanded = expandedQuestions[id];
              
              const diffColor = 
                q.difficulty === "Easy" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                (q.difficulty === "Medium" || q.difficulty === "Intermediate") ? "bg-amber-50 text-amber-700 border-amber-200" :
                "bg-red-50 text-red-700 border-red-200";

              return (
                <div key={idx} className="transition-colors hover:bg-gray-50/50">
                  <button 
                    onClick={() => toggleQuestion(id)}
                    className="w-full text-left px-6 py-5 flex justify-between items-start gap-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border", diffColor)}>
                          {q.difficulty || "Medium"}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-gray-100 text-gray-600 border-gray-200">
                          {q.category}
                        </span>
                      </div>
                      <h4 className="text-base font-semibold text-gray-900 leading-snug">
                        {q.question}
                      </h4>
                    </div>
                    <div className="flex-shrink-0 mt-1 flex items-center gap-2">
                      <Bookmark className="w-5 h-5 text-gray-300 hover:text-blue-500 transition-colors" />
                      {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                    </div>
                  </button>
                  
                  {isExpanded && (
                    <div className="px-6 pb-6 pt-2">
                      <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
                        <div className="p-5 space-y-6">
                          
                          <div>
                            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2 flex items-center">
                              <CheckCircle2 className="w-4 h-4 mr-1.5" /> Ideal Answer
                            </h5>
                            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap bg-white p-4 rounded-lg border border-gray-100">
                              {q.idealAnswer || q.expectedAnswer}
                            </p>
                          </div>

                          {(q.commonMistakes) && (
                            <div>
                              <h5 className="text-xs font-bold uppercase tracking-wider text-red-500 mb-2 flex items-center">
                                <AlertCircle className="w-4 h-4 mr-1.5" /> Common Mistakes
                              </h5>
                              <p className="text-sm text-gray-700 bg-red-50 p-3 rounded-lg border border-red-100">
                                {q.commonMistakes}
                              </p>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {(q.interviewerTips) && (
                              <div>
                                <h5 className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-2 flex items-center">
                                  <Lightbulb className="w-4 h-4 mr-1.5" /> Interviewer Tips
                                </h5>
                                <p className="text-sm text-gray-700 bg-amber-50 p-3 rounded-lg border border-amber-100">
                                  {q.interviewerTips}
                                </p>
                              </div>
                            )}

                            {(q.followUpQuestions && q.followUpQuestions.length > 0) && (
                              <div>
                                <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-2 flex items-center">
                                  <HelpCircle className="w-4 h-4 mr-1.5" /> Follow-up Questions
                                </h5>
                                <ul className="space-y-2">
                                  {q.followUpQuestions.map((fq: string, i: number) => (
                                    <li key={i} className="text-sm text-gray-700 flex items-start">
                                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 mr-2 flex-shrink-0"></span>
                                      {fq}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>

                          {(q.referenceLinks && q.referenceLinks.length > 0) && (
                            <div className="pt-4 border-t border-gray-200">
                              <h5 className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2 flex items-center">
                                <LinkIcon className="w-3.5 h-3.5 mr-1.5" /> Reference Materials
                              </h5>
                              <div className="flex flex-wrap gap-2">
                                {q.referenceLinks.map((link: string, i: number) => (
                                  <a key={i} href={link} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-white border border-gray-200 hover:border-blue-300 hover:text-blue-600 rounded-md text-xs font-medium text-gray-600 transition-colors truncate max-w-[200px]">
                                    {link}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
      <div className="mt-12 flex justify-center pb-8">
        <button onClick={() => alert("Generate More functionality coming soon!")} className="inline-flex items-center rounded-full bg-white px-8 py-3 text-sm font-semibold text-gray-900 shadow-sm border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all transform hover:-translate-y-0.5">
          <Sparkles className="-ml-1 mr-2 h-4 w-4 text-amber-600" />
          Generate More Questions
        </button>
      </div>
    </div>
  );
}
import { CheckCircle2, Sparkles } from "lucide-react";



