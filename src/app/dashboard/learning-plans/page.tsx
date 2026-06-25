/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { CheckCircle2, Circle, Clock, BookOpen, Sparkles, ChevronDown, ChevronRight, ListTodo, Video, Code2, Link as LinkIcon, FileText, Target } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import Link from "next/link";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function LearningPlansPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [planDoc, setPlanDoc] = useState<any | null>(null);
  
  const [expandedWeeks, setExpandedWeeks] = useState<Record<string, boolean>>({});
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "learningPlans"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    getDocs(q).then((snapshot) => {
      if (!snapshot.empty) {
        setPlanDoc({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      }
      setLoading(false);
    }).catch((error) => {
      console.error("Error fetching learning plan:", error);
      setLoading(false);
    });
  }, [user]);

  const toggleWeek = (id: string) => {
    setExpandedWeeks(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleDay = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedDays(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) {
    return (
      <div className="flex h-full min-h-[80vh] items-center justify-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-4 border-t-blue-600 border-blue-200 animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Loading your massive 24-week plan...</p>
        </div>
      </div>
    );
  }

  if (!planDoc || !planDoc.plan || !planDoc.plan.weeks || planDoc.plan.weeks.length === 0) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center py-16 bg-white shadow-sm rounded-xl border border-gray-100 flex flex-col items-center justify-center h-full">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 mb-4">
            <BookOpen className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="mt-2 text-xl font-bold text-gray-900">No Learning Plan Available</h3>
          <p className="mt-2 text-gray-500 max-w-md mx-auto mb-6">
            Generate your first career roadmap to receive a personalized 24-week schedule.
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

  const { weeks } = planDoc.plan;
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center">
          <ListTodo className="w-8 h-8 mr-3 text-indigo-600" />
          24-Week Learning Plan
        </h1>
        <p className="mt-2 text-gray-600 text-lg">
          Your comprehensive structured curriculum to master the <span className="font-semibold text-indigo-600">{planDoc.targetRole}</span> role.
        </p>
        
        <div className="mt-6 bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-6">
          <div className="flex-1">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-gray-700">Curriculum Progress</span>
              <span className="text-sm font-bold text-indigo-600">0%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
              <div className="bg-indigo-600 h-3 rounded-full transition-all duration-1000" style={{ width: '0%' }}></div>
            </div>
            <p className="text-xs text-gray-500 mt-2">Week 1 of 24 • Not Started</p>
          </div>
          <div className="hidden sm:block">
            <div className="flex gap-4 text-center">
              <div>
                <span className="block text-2xl font-bold text-gray-900">{weeks.length}</span>
                <span className="text-xs uppercase font-semibold text-gray-500">Total Weeks</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {weeks.map((week: any, weekIndex: number) => {
          const isWeekExpanded = expandedWeeks[`week-${weekIndex}`];
          const days = week.dailySchedule || {};

          return (
            <div key={weekIndex} className="bg-white shadow-sm rounded-xl border border-gray-200 overflow-hidden">
              <button 
                onClick={() => toggleWeek(`week-${weekIndex}`)}
                className={cn(
                  "w-full text-left px-6 py-5 flex items-center justify-between transition-colors",
                  isWeekExpanded ? "bg-indigo-50/50 border-b border-gray-100" : "hover:bg-gray-50"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg",
                    isWeekExpanded ? "bg-indigo-600 text-white shadow-md" : "bg-gray-100 text-gray-700"
                  )}>
                    {week.weekNumber || weekIndex + 1}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{week.goal}</h3>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span className="flex items-center"><Clock className="w-4 h-4 mr-1" /> {week.estimatedHours} hrs/week</span>
                      {week.weeklyProject && <span className="flex items-center"><Code2 className="w-4 h-4 mr-1 text-emerald-600" /> Project Focus</span>}
                    </div>
                  </div>
                </div>
                <div>
                  {isWeekExpanded ? <ChevronDown className="w-6 h-6 text-gray-400" /> : <ChevronRight className="w-6 h-6 text-gray-400" />}
                </div>
              </button>

              {isWeekExpanded && (
                <div className="bg-gray-50">
                  {/* Weekly Objectives Bar */}
                  <div className="px-6 py-4 border-b border-gray-200 bg-white grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {week.weeklyAssignment && (
                      <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
                        <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">Assignment</span>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{week.weeklyAssignment}</p>
                      </div>
                    )}
                    {week.weeklyProject && (
                      <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                        <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">Project</span>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{week.weeklyProject}</p>
                      </div>
                    )}
                    {week.weeklyQuiz && (
                      <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                        <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider">Quiz</span>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{week.weeklyQuiz}</p>
                      </div>
                    )}
                    {week.revisionDay && (
                      <div className="p-3 bg-purple-50 rounded-lg border border-purple-100">
                        <span className="text-[10px] uppercase font-bold text-purple-600 tracking-wider">Revision</span>
                        <p className="text-sm font-semibold text-gray-900 mt-1">{week.revisionDay}</p>
                      </div>
                    )}
                  </div>

                  <div className="divide-y divide-gray-200">
                    {daysOfWeek.map((dayName, dayIndex) => {
                      const day = days[dayName];
                      if (!day) return null;
                      
                      const dayId = `week-${weekIndex}-day-${dayIndex}`;
                      const isDayExpanded = expandedDays[dayId];

                      return (
                        <div key={dayName} className="bg-white">
                          <button 
                            onClick={(e) => toggleDay(dayId, e)}
                            className="w-full text-left px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <div className="flex-shrink-0 w-24">
                                <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">{dayName}</span>
                              </div>
                              <div>
                                <h4 className="text-base font-semibold text-gray-900">{day.studyTopic}</h4>
                                <div className="text-xs text-gray-500 mt-0.5 flex items-center">
                                  <Clock className="w-3 h-3 mr-1" /> {day.estimatedMinutes} mins
                                  <span className="mx-2">•</span>
                                  <Target className="w-3 h-3 mr-1 text-blue-500" /> {day.checkpoint}
                                </div>
                              </div>
                            </div>
                            <div>
                              {isDayExpanded ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                            </div>
                          </button>

                          {isDayExpanded && (
                            <div className="px-6 pb-6 pt-2 pl-[8.5rem] bg-gray-50/50">
                              <div className="space-y-4">
                                {day.practiceTask && (
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Practice Task</h5>
                                    <p className="text-sm text-gray-800 bg-white p-3 rounded-lg border border-gray-200">
                                      {day.practiceTask}
                                    </p>
                                  </div>
                                )}
                                
                                {day.codingExercise && (
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-1 flex items-center">
                                      <Code2 className="w-3 h-3 mr-1" /> Coding Exercise
                                    </h5>
                                    <p className="text-sm text-gray-800 bg-indigo-50 p-3 rounded-lg border border-indigo-100 font-mono text-xs">
                                      {day.codingExercise}
                                    </p>
                                  </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  {day.videoLinks && day.videoLinks.length > 0 && (
                                    <div>
                                      <h5 className="text-xs font-bold uppercase tracking-wider text-red-500 mb-2 flex items-center">
                                        <Video className="w-3 h-3 mr-1" /> Required Videos
                                      </h5>
                                      <ul className="space-y-1">
                                        {day.videoLinks.map((link: string, i: number) => (
                                          <li key={i} className="text-sm text-blue-600 hover:underline flex items-center truncate">
                                            <span className="w-1 h-1 rounded-full bg-red-500 mr-2 flex-shrink-0"></span>
                                            <a href={link} target="_blank" rel="noopener noreferrer" className="truncate">{link}</a>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}

                                  {day.documentationLinks && day.documentationLinks.length > 0 && (
                                    <div>
                                      <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-500 mb-2 flex items-center">
                                        <FileText className="w-3 h-3 mr-1" /> Documentation
                                      </h5>
                                      <ul className="space-y-1">
                                        {day.documentationLinks.map((link: string, i: number) => (
                                          <li key={i} className="text-sm text-blue-600 hover:underline flex items-center truncate">
                                            <span className="w-1 h-1 rounded-full bg-emerald-500 mr-2 flex-shrink-0"></span>
                                            <a href={link} target="_blank" rel="noopener noreferrer" className="truncate">{link}</a>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex justify-center pb-8">
        <button
          onClick={() => alert("Generate More functionality coming soon!")}
          className="inline-flex items-center rounded-full bg-white px-8 py-3 text-sm font-semibold text-gray-900 shadow-sm border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all transform hover:-translate-y-0.5"
        >
          <Sparkles className="-ml-1 mr-2 h-4 w-4 text-blue-600" />
          Generate More Weeks
        </button>
      </div>
    </div>
  );
}

