/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from "recharts";
import { 
  Target, AlertTriangle, TrendingUp, Sparkles, CheckCircle2, 
  BrainCircuit, Code2, Database, Layout, ShieldCheck, Gauge, Zap
} from "lucide-react";
import Link from "next/link";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function SkillGapPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [skillGap, setSkillGap] = useState<any | null>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "skillGap"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    getDocs(q).then((snapshot) => {
      if (!snapshot.empty) {
        setSkillGap({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      }
      setLoading(false);
    }).catch((error) => {
      console.error("Error fetching skill gap:", error);
      setLoading(false);
    });
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-full min-h-[80vh] items-center justify-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-4 border-t-blue-600 border-blue-200 animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Analyzing your massive skill gap profile...</p>
        </div>
      </div>
    );
  }

  if (!skillGap || !skillGap.data) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center py-16 bg-white shadow-sm rounded-xl border border-gray-100 flex flex-col items-center justify-center h-full">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 mb-4">
            <TrendingUp className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="mt-2 text-xl font-bold text-gray-900">No Skill Gap Analysis Available</h3>
          <p className="mt-2 text-gray-500 max-w-md mx-auto mb-6">
            Generate your first career roadmap to see a detailed analysis of your current skills versus your target role.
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

  const { data } = skillGap;

  const radarData = [
    { subject: 'Technical', A: data.technicalSkills?.length || 50, fullMark: 100 },
    { subject: 'Soft Skills', A: data.softSkills?.length || 60, fullMark: 100 },
    { subject: 'Frameworks', A: data.frameworks?.length || 40, fullMark: 100 },
    { subject: 'Databases', A: data.databases?.length || 30, fullMark: 100 },
    { subject: 'DevOps', A: data.devOps?.length || 20, fullMark: 100 },
    { subject: 'Security', A: data.security?.length || 10, fullMark: 100 },
  ];

  const renderSkillTable = (title: string, icon: React.ReactNode, skills: any[]) => {
    if (!skills || skills.length === 0) return null;
    
    return (
      <div className="bg-white shadow-sm rounded-xl border border-gray-100 overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center bg-gray-50/50">
          {icon}
          <h3 className="text-lg font-bold text-gray-900 ml-3">{title}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Skill</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Level</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Target Level</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {skills.map((skill, idx) => (
                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{skill.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{skill.currentLevel}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{skill.targetLevel}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{skill.estimatedLearningTime}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider",
                      skill.importance === "High" ? "bg-red-100 text-red-800" :
                      skill.importance === "Medium" ? "bg-amber-100 text-amber-800" :
                      "bg-blue-100 text-blue-800"
                    )}>
                      {skill.importance || skill.difficulty}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center">
          <Target className="w-8 h-8 mr-3 text-blue-600" />
          Skill Gap Analysis
        </h1>
        <p className="mt-2 text-gray-600 text-lg">
          Detailed metrics evaluating your readiness for <span className="font-semibold text-blue-600">{skillGap.targetRole}</span>.
        </p>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Overall Score</span>
          <span className="text-4xl font-extrabold text-blue-600">{data.currentScore || 45}%</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Interview Ready</span>
          <span className="text-4xl font-extrabold text-indigo-600">{data.interviewReadiness || 30}%</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Portfolio Ready</span>
          <span className="text-4xl font-extrabold text-emerald-600">{data.portfolioReadiness || 25}%</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Confidence</span>
          <span className="text-4xl font-extrabold text-amber-500">{data.confidenceScore || 50}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-6 text-center">Skill Distribution</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="#e5e7eb" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#9ca3af' }} />
                  <Radar name="Skills" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-600 mb-4 flex items-center">
              <CheckCircle2 className="w-5 h-5 mr-2" /> Current Strengths
            </h3>
            <ul className="space-y-3">
              {(data.currentStrengths || []).map((str: string, i: number) => (
                <li key={i} className="flex items-start text-sm text-gray-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 mr-2.5 flex-shrink-0"></span>
                  {str}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-red-600 mb-4 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" /> Priority Weaknesses
            </h3>
            <ul className="space-y-3">
              {(data.weaknesses || data.missingSkills || []).map((wk: string, i: number) => (
                <li key={i} className="flex items-start text-sm text-gray-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 mr-2.5 flex-shrink-0"></span>
                  {wk}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-2">
          {renderSkillTable("Technical Skills", <Code2 className="w-6 h-6 text-blue-600" />, data.technicalSkills)}
          {renderSkillTable("Frameworks & Libraries", <Layout className="w-6 h-6 text-indigo-600" />, [...(data.frameworks || []), ...(data.libraries || [])])}
          {renderSkillTable("Databases & Cloud", <Database className="w-6 h-6 text-emerald-600" />, [...(data.databases || []), ...(data.cloud || [])])}
          {renderSkillTable("DevOps & Testing", <Gauge className="w-6 h-6 text-amber-600" />, [...(data.devOps || []), ...(data.testing || [])])}
          {renderSkillTable("Soft Skills", <BrainCircuit className="w-6 h-6 text-purple-600" />, data.softSkills)}
        </div>
      </div>
    </div>
  );
}

