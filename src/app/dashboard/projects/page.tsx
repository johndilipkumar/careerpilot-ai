/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { Briefcase, Clock, Code2, Sparkles, CheckCircle2, ChevronRight, ChevronDown, ListTodo, Server, Database, GitBranch, TerminalSquare, Rocket, Search, Target, AlertCircle } from "lucide-react";
import Link from "next/link";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<any[]>([]);
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("All");

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "projects"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    getDocs(q).then((snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      
      const difficultyOrder: Record<string, number> = { "Beginner": 1, "Intermediate": 2, "Advanced": 3, "Expert": 4 };
      data.sort((a, b) => (difficultyOrder[a.difficulty] || 0) - (difficultyOrder[b.difficulty] || 0));

      setProjects(data);
      setLoading(false);
    }).catch((error) => {
      console.error("Error fetching projects:", error);
      setLoading(false);
    });
  }, [user]);

  const toggleProject = (id: string) => {
    setExpandedProjects(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[80vh] items-center justify-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-4 border-t-blue-600 border-blue-200 animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Loading your massive portfolio projects...</p>
        </div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center py-16 bg-white shadow-sm rounded-xl border border-gray-100 flex flex-col items-center justify-center h-full">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 mb-4">
            <Briefcase className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="mt-2 text-xl font-bold text-gray-900">No Projects Available</h3>
          <p className="mt-2 text-gray-500 max-w-md mx-auto mb-6">
            Generate your first career roadmap to receive personalized portfolio projects.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <Sparkles className="-ml-1 mr-2 h-5 w-5" />
            Generate Roadmap
          </Link>
        </div>
      </div>
    );
  }

  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.techStack?.join(" ").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = filterDifficulty === "All" || p.difficulty === filterDifficulty;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center">
            <Briefcase className="w-8 h-8 mr-3 text-blue-600" />
            Portfolio Projects
          </h1>
          <p className="mt-2 text-gray-600 text-lg">
            Build these highly detailed projects to assemble a world-class portfolio.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search projects or tech..." 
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
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Expert">Expert</option>
          </select>
        </div>
      </div>

      <div className="space-y-6">
        {filteredProjects.map((project, idx) => {
          const isExpanded = expandedProjects[project.id];
          
          const diffColor = 
            project.difficulty === "Beginner" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
            project.difficulty === "Intermediate" ? "bg-blue-50 text-blue-700 border-blue-200" :
            project.difficulty === "Advanced" ? "bg-purple-50 text-purple-700 border-purple-200" :
            "bg-rose-50 text-rose-700 border-rose-200";

          return (
            <div key={project.id} className="bg-white shadow-sm hover:shadow-md transition-shadow rounded-xl border border-gray-200 overflow-hidden">
              <div 
                className="p-6 cursor-pointer select-none"
                onClick={() => toggleProject(project.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 pr-8">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{project.title}</h3>
                      <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border", diffColor)}>
                        {project.difficulty}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed mb-4">
                      {project.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-gray-500">
                      <div className="flex items-center bg-gray-50 px-2.5 py-1.5 rounded-md border border-gray-100">
                        <Clock className="w-4 h-4 mr-1.5 text-gray-400" />
                        {project.duration || project.estimatedTime}
                      </div>
                      <div className="flex items-center gap-2">
                        {project.techStack?.slice(0, 4).map((tech: string, i: number) => (
                          <span key={i} className="px-2 py-1 bg-gray-100 text-gray-700 rounded-md">
                            {tech}
                          </span>
                        ))}
                        {(project.techStack?.length || 0) > 4 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded-md">
                            +{(project.techStack?.length || 0) - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0 mt-1">
                    <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                      {isExpanded ? <ChevronDown className="w-6 h-6 text-gray-400" /> : <ChevronRight className="w-6 h-6 text-gray-400" />}
                    </button>
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50/30">
                  <div className="p-6">
                    {/* Objectives and Problem Statement */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-2 flex items-center">
                          <Target className="w-4 h-4 mr-2" /> Objective
                        </h4>
                        <p className="text-sm text-gray-800 leading-relaxed mb-4">
                          {project.objective || "Build a full-stack application following industry best practices."}
                        </p>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-rose-500 mb-2 flex items-center">
                          <AlertCircle className="w-4 h-4 mr-2" /> Problem Statement
                        </h4>
                        <p className="text-sm text-gray-800 leading-relaxed">
                          {project.problemStatement || project.realWorldUse || "Solves a real-world user problem through modern architecture."}
                        </p>
                      </div>
                      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-500 mb-2 flex items-center">
                          <Briefcase className="w-4 h-4 mr-2" /> Resume & Portfolio Impact
                        </h4>
                        <p className="text-sm text-gray-800 leading-relaxed mb-4">
                          {project.resumeImpact || project.resumeValue || "Highlights key engineering capabilities."}
                        </p>
                        <p className="text-sm text-gray-800 leading-relaxed">
                          {project.portfolioImpact || "Serves as a robust portfolio piece demonstrating full-stack proficiency."}
                        </p>
                      </div>
                    </div>

                    {/* Tech Stack Details */}
                    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm mb-8">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-4 flex items-center border-b border-gray-100 pb-2">
                        <Server className="w-5 h-5 mr-2 text-blue-500" /> Architecture & Technologies
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        <div>
                          <span className="block text-xs font-bold text-gray-500 uppercase mb-2">Core Stack</span>
                          <div className="flex flex-col gap-1.5">
                            {project.techStack?.map((t: string, i: number) => (
                              <span key={i} className="text-sm text-gray-800 flex items-center">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-2"></span>{t}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-gray-500 uppercase mb-2">Libraries</span>
                          <div className="flex flex-col gap-1.5">
                            {project.libraries?.map((t: string, i: number) => (
                              <span key={i} className="text-sm text-gray-800 flex items-center">
                                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mr-2"></span>{t}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-gray-500 uppercase mb-2">APIs & DB</span>
                          <div className="flex flex-col gap-1.5">
                            <span className="text-sm text-gray-800 flex items-center">
                              <Database className="w-3.5 h-3.5 mr-1.5 text-gray-400" />{project.database || "None"}
                            </span>
                            {project.apis?.map((t: string, i: number) => (
                              <span key={i} className="text-sm text-gray-800 flex items-center">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-2"></span>{t}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-gray-500 uppercase mb-2">Deployment</span>
                          <span className="text-sm text-gray-800 flex items-center">
                            <Rocket className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />{project.deployment || "Vercel / AWS"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Checklists & Implementation */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-3 flex items-center">
                            <ListTodo className="w-4 h-4 mr-2 text-indigo-500" /> Core Features
                          </h4>
                          <ul className="space-y-2">
                            {(project.features || project.featuresChecklist || []).map((f: string, i: number) => (
                              <li key={i} className="flex items-start text-sm text-gray-700">
                                <CheckCircle2 className="w-4 h-4 mr-2 text-indigo-400 flex-shrink-0 mt-0.5" />
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        {(project.advancedFeatures || project.stretchGoals) && (
                          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-3 flex items-center">
                              <Sparkles className="w-4 h-4 mr-2 text-amber-500" /> Stretch Goals
                            </h4>
                            <ul className="space-y-2">
                              {(project.stretchGoals || project.advancedFeatures || []).map((f: string, i: number) => (
                                <li key={i} className="flex items-start text-sm text-gray-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0 mt-2 mr-2.5"></span>
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-3 flex items-center">
                            <TerminalSquare className="w-4 h-4 mr-2 text-slate-700" /> Implementation Steps
                          </h4>
                          <div className="space-y-3">
                            {(project.stepByStepImplementation || project.milestones || []).map((step: string, i: number) => (
                              <div key={i} className="flex gap-3">
                                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                                  {i + 1}
                                </div>
                                <p className="text-sm text-gray-800 pt-0.5">{step}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-3 flex items-center">
                              <GitBranch className="w-4 h-4 mr-2 text-gray-700" /> GitHub Requirements
                            </h4>
                            <ul className="space-y-2">
                              {(project.githubReadme ? [project.githubReadme] : project.githubChecklist || []).map((req: string, i: number) => (
                                <li key={i} className="flex items-start text-sm text-gray-600">
                                  <span className="text-gray-400 mr-2 font-mono">-</span>
                                  <span>{req}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          
                          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-3 flex items-center">
                              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" /> Deployment Checklist
                            </h4>
                            <ul className="space-y-2">
                              {(project.deploymentChecklist || project.testingChecklist || project.deliverables || []).map((req: string, i: number) => (
                                <li key={i} className="flex items-start text-sm text-gray-600">
                                  <div className="w-3.5 h-3.5 rounded border border-gray-300 mr-2.5 mt-0.5 flex-shrink-0"></div>
                                  <span>{req}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-12 flex justify-center pb-8">
        <button onClick={() => alert("Generate More functionality coming soon!")} className="inline-flex items-center rounded-full bg-white px-8 py-3 text-sm font-semibold text-gray-900 shadow-sm border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all transform hover:-translate-y-0.5">
          <Sparkles className="-ml-1 mr-2 h-4 w-4 text-emerald-600" />
          Generate More Projects
        </button>
      </div>
    </div>
  );
}
