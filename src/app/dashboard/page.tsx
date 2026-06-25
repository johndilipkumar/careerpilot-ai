/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, orderBy, limit, writeBatch, getDocs } from "firebase/firestore";
import Link from "next/link";
import { 
  Map, 
  Target, 
  BookOpen, 
  Briefcase, 
  Sparkles,
  MessageSquare,
  TrendingUp,
  DollarSign,
  Award,
  Trash2,
  CheckCircle2,
  CircleDashed,
  AlertCircle
} from "lucide-react";

export default function DashboardOverview() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [latestRoadmap, setLatestRoadmap] = useState<any | null>(null);

  const [stats, setStats] = useState({
    roadmaps: 0,
    projects: 0,
    learningPlans: 0,
  });
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetRole, setTargetRole] = useState("");
  const [currentSkills, setCurrentSkills] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Junior");
  
  // Pipeline State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [currentStep, setCurrentStep] = useState(0); 
  const [sessionId, setSessionId] = useState("");

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!user) {
      const timer = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(timer);
    }

    const roadmapsQ = query(
      collection(db, "roadmaps"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(1)
    );

    const unsubscribeRoadmaps = onSnapshot(roadmapsQ, (snap) => {
      if (!snap.empty) {
        setLatestRoadmap({ id: snap.docs[0].id, ...snap.docs[0].data() });
      } else {
        setLatestRoadmap(null);
      }
      setLoading(false);
    });

    const allRoadmapsQ = query(collection(db, "roadmaps"), where("userId", "==", user.uid));
    const unsubscribeAllRoadmaps = onSnapshot(allRoadmapsQ, (snap) => {
      setStats((s) => ({ ...s, roadmaps: snap.size }));
    });

    const projectsQ = query(collection(db, "projects"), where("userId", "==", user.uid));
    const unsubscribeProjects = onSnapshot(projectsQ, (snap) => {
      setStats((s) => ({ ...s, projects: snap.size }));
    });

    const plansQ = query(collection(db, "learningPlans"), where("userId", "==", user.uid));
    const unsubscribePlans = onSnapshot(plansQ, (snap) => {
      setStats((s) => ({ ...s, learningPlans: snap.size }));
    });

    return () => {
      unsubscribeRoadmaps();
      unsubscribeAllRoadmaps();
      unsubscribeProjects();
      unsubscribePlans();
    };
  }, [user]);

  const handleGenerateRoadmap = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;
    
    setIsGenerating(true);
    setGenerateError("");

    try {
      const activeSessionId = sessionId || crypto.randomUUID();
      if (!sessionId) setSessionId(activeSessionId);

      const basePayload = {
        userId: user.uid,
        sessionId: activeSessionId,
        targetRole,
        currentSkills: currentSkills.split(",").map(s => s.trim()).filter(Boolean),
        experienceLevel
      };

      // Step 1
      if (currentStep <= 1) {
        setCurrentStep(1);
        const res1 = await fetch("/api/generate-step1-roadmap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(basePayload)
        });
        if (!res1.ok) {
          const err = await res1.json();
          throw new Error(`Step 1 (Roadmap) failed: ${err.error || 'Unknown error'}`);
        }
      }

      // Step 2
      if (currentStep <= 2) {
        setCurrentStep(2);
        const res2 = await fetch("/api/generate-step2-skillgap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(basePayload)
        });
        if (!res2.ok) {
          const err = await res2.json();
          throw new Error(`Step 2 (Skill Gap) failed: ${err.error || 'Unknown error'}`);
        }
      }

      // Parallel execution for Steps 3, 4, and 5
      if (currentStep <= 3) {
        setCurrentStep(3);
        const fetchStep = async (url: string, name: string) => {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(basePayload)
          });
          if (!res.ok) {
            const err = await res.json();
            throw new Error(`${name} failed: ${err.error || 'Unknown error'}`);
          }
        };

        const fetchOptionalStep = async (url: string, name: string) => {
          try {
            const res = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(basePayload)
            });
            if (!res.ok) {
              console.warn(`${name} failed. It will be marked as pending.`);
            }
          } catch (err) {
            console.error(`Failed to fetch ${name}`, err);
          }
        };

        await Promise.all([
          fetchStep("/api/generate-step3-learningplan", "Step 3 (Learning Plan)"),
          fetchStep("/api/generate-step4-projects", "Step 4 (Projects)"),
          fetchOptionalStep("/api/generate-interview-technical", "Interview Technical"),
          fetchOptionalStep("/api/generate-interview-behavioral", "Interview Behavioral")
        ]);
      }

      // Completion
      setCurrentStep(6);
      setTimeout(() => {
        setIsModalOpen(false);
        setTargetRole("");
        setCurrentSkills("");
        setCurrentStep(0);
        setSessionId("");
      }, 1000);

    } catch (error) {
      console.error("Generation error:", error);
      setGenerateError(error instanceof Error ? error.message : "An unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteRoadmap = async () => {
    if (!user || !latestRoadmap?.sessionId) return;
    setIsDeleting(true);
    setDeleteError("");

    try {
      const batch = writeBatch(db);
      const collectionsToDelete = [
        "careerSessions", 
        "roadmaps", 
        "learningPlans", 
        "projects", 
        "skillGap", 
        "interviewPrep", 
        "progress"
      ];
      
      let docsCount = 0;
      
      for (const coll of collectionsToDelete) {
        const q = query(
          collection(db, coll), 
          where("userId", "==", user.uid),
          where("sessionId", "==", latestRoadmap.sessionId)
        );
        const snapshot = await getDocs(q);
        snapshot.forEach(doc => {
          batch.delete(doc.ref);
          docsCount++;
        });
      }

      if (docsCount > 0) {
        await batch.commit();
      }
      
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error("Error deleting roadmap:", error);
      setDeleteError("Failed to delete roadmap. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[80vh] items-center justify-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-4 border-t-blue-600 border-blue-200 animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1, label: "Overview & Roadmap" },
    { num: 2, label: "Skill Gap Analysis" },
    { num: 3, label: "24-Week Learning Plan" },
    { num: 4, label: "Portfolio Projects" },
    { num: 5, label: "Interview Preparation" },
  ];

  const currentPercentage = currentStep === 6 ? 100 : currentStep === 0 ? 0 : ((currentStep - 1) / 5) * 100;

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative w-full space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Career Dashboard</h1>
          <p className="mt-2 text-gray-600">Welcome back, {user?.email}.</p>
        </div>
        <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-3">
          {latestRoadmap && (
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center justify-center rounded-full bg-red-50 text-red-600 px-6 py-3 text-sm font-semibold shadow-sm hover:bg-red-100 border border-red-200 transition-all transform hover:scale-105"
            >
              <Trash2 className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
              Delete Roadmap
            </button>
          )}
          <button
            onClick={() => {
              setCurrentStep(0);
              setSessionId("");
              setGenerateError("");
              setIsModalOpen(true);
            }}
            className="inline-flex items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-gray-800 transition-all transform hover:scale-105"
          >
            <Sparkles className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
            Generate New Roadmap
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 mb-8">
        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-100 p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-blue-50 rounded-md p-3">
              <Map className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Roadmaps</dt>
                <dd className="text-2xl font-bold text-gray-900">{stats.roadmaps}</dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-100 p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-indigo-50 rounded-md p-3">
              <BookOpen className="h-6 w-6 text-indigo-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Learning Plans</dt>
                <dd className="text-2xl font-bold text-gray-900">{stats.learningPlans}</dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-white overflow-hidden shadow-sm rounded-xl border border-gray-100 p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-emerald-50 rounded-md p-3">
              <Briefcase className="h-6 w-6 text-emerald-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Active Projects</dt>
                <dd className="text-2xl font-bold text-gray-900">{stats.projects}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {latestRoadmap ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white shadow-sm rounded-xl border border-gray-100 overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-lg font-bold text-gray-900 flex items-center">
                  <Target className="w-5 h-5 mr-2 text-blue-600" />
                  Career Summary
                </h3>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <h4 className="text-xl font-bold text-gray-900">{latestRoadmap.overview?.professionalTitle || latestRoadmap.targetRole}</h4>
                  <p className="mt-2 text-gray-600 leading-relaxed text-sm">
                    {latestRoadmap.overview?.careerSummary || "Loading career summary..."}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50/50 rounded-lg p-4 border border-blue-100">
                    <TrendingUp className="w-5 h-5 text-blue-600 mb-2" />
                    <span className="block text-xs font-semibold text-gray-500 uppercase">Demand</span>
                    <span className="font-bold text-gray-900">{latestRoadmap.overview?.marketDemand || "High"}</span>
                  </div>
                  <div className="bg-emerald-50/50 rounded-lg p-4 border border-emerald-100">
                    <DollarSign className="w-5 h-5 text-emerald-600 mb-2" />
                    <span className="block text-xs font-semibold text-gray-500 uppercase">Salary</span>
                    <span className="font-bold text-gray-900">{latestRoadmap.overview?.expectedSalaryRange || "N/A"}</span>
                  </div>
                  <div className="bg-purple-50/50 rounded-lg p-4 border border-purple-100">
                    <Award className="w-5 h-5 text-purple-600 mb-2" />
                    <span className="block text-xs font-semibold text-gray-500 uppercase">Outlook</span>
                    <span className="font-bold text-gray-900">{latestRoadmap.overview?.jobOutlook || "Excellent"}</span>
                  </div>
                  <div className="bg-amber-50/50 rounded-lg p-4 border border-amber-100">
                    <Briefcase className="w-5 h-5 text-amber-600 mb-2" />
                    <span className="block text-xs font-semibold text-gray-500 uppercase">Time</span>
                    <span className="font-bold text-gray-900">{latestRoadmap.overview?.estimatedCompletionTime || "3-6 months"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100">
                  <div>
                    <h5 className="text-sm font-bold text-gray-900 mb-3">Required Certifications</h5>
                    <ul className="space-y-2">
                      {(latestRoadmap.overview?.requiredCertifications || []).map((cert: string, i: number) => (
                        <li key={i} className="text-sm text-gray-600 flex items-start">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 mr-2"></span>
                          {cert}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-gray-900 mb-3">Portfolio Requirements</h5>
                    <ul className="space-y-2">
                      {(latestRoadmap.overview?.portfolioRequirements || []).map((req: string, i: number) => (
                        <li key={i} className="text-sm text-gray-600 flex items-start">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 mr-2"></span>
                          {req}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white shadow-sm rounded-xl border border-gray-100 overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/50">
                <h3 className="text-lg font-bold text-gray-900 flex items-center">
                  <Map className="w-5 h-5 mr-2 text-indigo-600" />
                  Roadmap Timeline
                </h3>
              </div>
              <div className="p-6">
                <div className="space-y-8">
                  {latestRoadmap.plan?.phases?.map((phase: any, index: number) => (
                    <div key={index} className="relative pl-8 border-l-2 border-gray-200 last:border-0 pb-2 last:pb-0">
                      <div className="absolute -left-[11px] top-0 h-5 w-5 rounded-full bg-white border-4 border-blue-600"></div>
                      <div className="mb-1 flex items-center justify-between">
                        <h6 className="font-bold text-gray-900 text-lg">{phase.title || phase.phaseName}</h6>
                        <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                          {phase.duration}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-4">{phase.description}</p>
                      
                      {phase.skills && phase.skills.length > 0 && (
                        <div className="mb-4">
                          <h6 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Key Skills</h6>
                          <div className="flex flex-wrap gap-2">
                            {phase.skills.map((skill: string, i: number) => (
                              <span key={i} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-md">{skill}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                        <h6 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Milestones</h6>
                        <ul className="space-y-1">
                          {(phase.weeklyMilestones || phase.milestones || []).map((m: string, i: number) => (
                            <li key={i} className="text-sm text-gray-700 flex items-start">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 mr-2"></span>
                              {m}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-8">
            <div className="bg-white shadow-sm rounded-xl border border-gray-100 sticky top-8">
              <div className="px-6 py-5 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Career Actions</h3>
              </div>
              <ul className="divide-y divide-gray-100">
                <li className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <Link href="/dashboard/skill-gap" className="flex items-center justify-between group">
                    <div className="flex items-center">
                      <Target className="h-5 w-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Review Skill Gap</p>
                        <p className="text-xs text-gray-500">Analyze required competencies.</p>
                      </div>
                    </div>
                    <span className="text-blue-600">&rarr;</span>
                  </Link>
                </li>
                <li className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <Link href="/dashboard/learning-plans" className="flex items-center justify-between group">
                    <div className="flex items-center">
                      <BookOpen className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Learning Plan</p>
                        <p className="text-xs text-gray-500">Track 24-week execution schedule.</p>
                      </div>
                    </div>
                    <span className="text-indigo-600">&rarr;</span>
                  </Link>
                </li>
                <li className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <Link href="/dashboard/projects" className="flex items-center justify-between group">
                    <div className="flex items-center">
                      <Briefcase className="h-5 w-5 text-gray-400 group-hover:text-emerald-500 transition-colors" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Portfolio Projects</p>
                        <p className="text-xs text-gray-500">Build 10-15 detailed applications.</p>
                      </div>
                    </div>
                    <span className="text-emerald-600">&rarr;</span>
                  </Link>
                </li>
                <li className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <Link href="/dashboard/interview-prep" className="flex items-center justify-between group">
                    <div className="flex items-center">
                      <MessageSquare className="h-5 w-5 text-gray-400 group-hover:text-amber-500 transition-colors" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Interview Prep</p>
                        <p className="text-xs text-gray-500">Practice tailored mock questions.</p>
                      </div>
                    </div>
                    <span className="text-amber-600">&rarr;</span>
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-white shadow-sm rounded-xl border border-gray-100 flex flex-col items-center justify-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 mb-6">
            <Sparkles className="h-10 w-10 text-blue-600" />
          </div>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">No roadmap found</h3>
          <p className="mt-3 text-base text-gray-500 max-w-lg mx-auto mb-8">
            Generate your first AI roadmap to begin your career journey.
          </p>
          <button
            type="button"
            className="inline-flex items-center rounded-full bg-black px-8 py-4 text-base font-semibold text-white shadow-xl hover:bg-gray-800 transition-all transform hover:scale-105"
            onClick={() => {
              setCurrentStep(0);
              setSessionId("");
              setGenerateError("");
              setIsModalOpen(true);
            }}
          >
            <Sparkles className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
            Generate New Roadmap
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-md transition-opacity" 
            onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
          ></div>

          <div className="relative bg-white border border-gray-200 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all z-10 p-8 text-gray-900">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 mb-6">
              <Trash2 className="h-8 w-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-2 text-center">Delete Career Roadmap?</h2>
            
            <div className="text-sm text-gray-600 mb-6 space-y-3">
              <p className="text-center">This will permanently delete:</p>
              <ul className="list-disc pl-8 space-y-1 text-gray-700 font-medium bg-red-50 rounded-xl p-4 border border-red-100">
                <li>Roadmap</li>
                <li>Learning Plans</li>
                <li>Skill Gap Analysis</li>
                <li>Projects</li>
                <li>Interview Preparation</li>
                <li>Career Session</li>
                <li>Progress</li>
              </ul>
              <p className="font-bold text-red-600 text-center mt-4">This action cannot be undone.</p>
            </div>

            {deleteError && (
              <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-center">
                <p className="text-sm font-semibold text-red-600">{deleteError}</p>
              </div>
            )}

            <div className="flex gap-3 mt-8">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
                className="flex-1 py-3 px-4 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteRoadmap}
                disabled={isDeleting}
                className="flex-1 py-3 px-4 rounded-xl font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Deleting...
                  </>
                ) : (
                  "Delete Permanently"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate Roadmap Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-md transition-opacity" 
            onClick={() => !isGenerating && setIsModalOpen(false)}
          ></div>

          <div className="relative bg-[#0a0a0a] border border-white/10 rounded-3xl shadow-[0_0_60px_rgba(0,0,0,0.5)] w-full max-w-xl overflow-hidden transform transition-all z-10 p-8 text-white">
            {!isGenerating && currentStep === 0 ? (
              <>
                <h2 className="text-2xl font-bold tracking-tight mb-2">Generate Premium Roadmap</h2>
                <p className="text-gray-400 text-sm mb-6">Enter your details and let AI design an extensive professional career path.</p>

                {generateError && (
                  <div className="mb-6 p-3 rounded-xl bg-red-900/30 border border-red-500/50 flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-400">{generateError}</p>
                  </div>
                )}

                <form onSubmit={handleGenerateRoadmap} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Target Role
                    </label>
                    <input
                      type="text"
                      required
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="Senior Machine Learning Engineer"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Current Skills
                    </label>
                    <input
                      type="text"
                      required
                      value={currentSkills}
                      onChange={(e) => setCurrentSkills(e.target.value)}
                      placeholder="Python, PyTorch, Docker"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Experience Level
                    </label>
                    <select
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white/20 transition-all appearance-none"
                    >
                      <option value="Beginner" className="bg-[#0a0a0a]">Beginner (0-1 years)</option>
                      <option value="Junior" className="bg-[#0a0a0a]">Junior (1-3 years)</option>
                      <option value="Mid-Level" className="bg-[#0a0a0a]">Mid-Level (3-5 years)</option>
                      <option value="Senior" className="bg-[#0a0a0a]">Senior (5+ years)</option>
                    </select>
                  </div>

                  <div className="pt-6 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 py-3 px-4 rounded-xl font-medium text-gray-300 bg-white/5 hover:bg-white/10 border border-white/5 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 px-4 rounded-xl font-medium text-black bg-white hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                    >
                      Begin Generation
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="py-4">
                <h2 className="text-2xl font-bold tracking-tight mb-2 text-center">Architecting Your Career</h2>
                <p className="text-gray-400 text-sm mb-8 text-center">Running intensive AI models. This may take a few minutes.</p>
                
                <div className="w-full bg-white/10 rounded-full h-2.5 mb-8 overflow-hidden">
                  <div className="bg-blue-500 h-2.5 rounded-full transition-all duration-500 ease-out" style={{ width: `${currentPercentage}%` }}></div>
                </div>

                <div className="space-y-4">
                  {steps.map((step) => {
                    const isCompleted = currentStep > step.num;
                    const isCurrent = currentStep === step.num;
                    const isPending = currentStep < step.num;

                    return (
                      <div key={step.num} className={`flex items-center gap-4 ${isPending ? 'opacity-40' : 'opacity-100'}`}>
                        <div className="flex-shrink-0">
                          {isCompleted ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                          ) : isCurrent ? (
                            <div className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin"></div>
                          ) : (
                            <CircleDashed className="w-6 h-6 text-gray-500" />
                          )}
                        </div>
                        <div>
                          <p className={`font-semibold ${isCurrent ? 'text-white' : isCompleted ? 'text-gray-300' : 'text-gray-500'}`}>
                            {step.label}
                          </p>
                          {isCurrent && <p className="text-xs text-blue-400 mt-0.5">Generating with NVIDIA AI...</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {generateError && (
                  <div className="mt-8 p-4 rounded-xl bg-red-900/30 border border-red-500/50 text-center">
                    <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-red-400 mb-4">{generateError}</p>
                    <div className="flex gap-3 justify-center">
                      <button
                        onClick={() => setIsModalOpen(false)}
                        className="py-2 px-6 rounded-lg font-medium text-gray-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleGenerateRoadmap()}
                        className="py-2 px-6 rounded-lg font-medium text-black bg-white hover:bg-gray-200 transition-colors"
                      >
                        Retry Failed Step
                      </button>
                    </div>
                  </div>
                )}
                
                {currentStep === 6 && !generateError && (
                  <div className="mt-8 text-center text-emerald-400 font-bold animate-pulse">
                    Saving & Finalizing Workspace...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
