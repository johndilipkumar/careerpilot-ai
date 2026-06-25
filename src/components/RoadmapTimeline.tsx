"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, CheckCircle, Circle, Clock, Target, Info } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Utility for Tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface TimelineItemData {
  id: string;
  skill: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  completed?: boolean;
}

interface RoadmapTimelineProps {
  items: TimelineItemData[];
  onToggleComplete?: (id: string, isCompleted: boolean) => void;
}

export function RoadmapTimeline({ items, onToggleComplete }: RoadmapTimelineProps) {
  return (
    <div className="relative pl-4 md:pl-0">
      {/* Vertical Timeline Line */}
      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200 hidden md:block"></div>
      
      <div className="space-y-6 relative">
        {items.map((item) => (
          <TimelineNode 
            key={item.id} 
            item={item} 
            onToggleComplete={onToggleComplete}
          />
        ))}
      </div>
    </div>
  );
}

function TimelineNode({ 
  item, 
  onToggleComplete 
}: { 
  item: TimelineItemData; 
  onToggleComplete?: (id: string, isCompleted: boolean) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isCompleted = item.completed || false;

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case "beginner": return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "intermediate": return "bg-amber-100 text-amber-700 border-amber-200";
      case "advanced": return "bg-rose-100 text-rose-700 border-rose-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleComplete) {
      onToggleComplete(item.id, !isCompleted);
    }
  };

  return (
    <div className="relative md:pl-16">
      {/* Node Indicator / Progress Tracker */}
      <div className="absolute left-0 top-6 hidden md:flex items-center justify-center w-8 h-8 -ml-4 bg-white z-10">
        <button 
          onClick={handleToggle}
          className={cn(
            "rounded-full p-0.5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500",
            isCompleted ? "text-blue-600 bg-blue-50" : "text-gray-300 hover:text-blue-400 bg-white"
          )}
          aria-label={isCompleted ? "Mark as incomplete" : "Mark as complete"}
        >
          {isCompleted ? (
            <CheckCircle className="w-7 h-7 fill-current" />
          ) : (
            <Circle className="w-7 h-7 stroke-2" />
          )}
        </button>
      </div>

      {/* Content Card */}
      <motion.div 
        layout
        className={cn(
          "bg-white border rounded-xl shadow-sm transition-all duration-200",
          isCompleted ? "border-blue-200 bg-blue-50/30" : "border-gray-200 hover:border-blue-300 hover:shadow-md",
          isExpanded ? "ring-1 ring-blue-500 border-blue-500" : ""
        )}
      >
        <div 
          className="p-5 cursor-pointer select-none"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-2">
                <h3 className={cn(
                  "text-lg font-bold transition-colors",
                  isCompleted ? "text-gray-500 line-through decoration-2 decoration-blue-500/50" : "text-gray-900"
                )}>
                  {item.skill}
                </h3>
                
                <div className="flex flex-wrap gap-2">
                  <span className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                    getDifficultyColor(item.difficulty)
                  )}>
                    <Target className="w-3 h-3 mr-1" />
                    {item.difficulty}
                  </span>
                  
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                    <Clock className="w-3 h-3 mr-1" />
                    {item.duration}
                  </span>
                </div>
              </div>
              
              {!isExpanded && (
                <p className="text-gray-500 text-sm line-clamp-1 mt-1">
                  {item.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {/* Mobile Complete Toggle */}
              <button 
                onClick={handleToggle}
                className="md:hidden text-gray-400 p-1"
              >
                {isCompleted ? <CheckCircle className="w-6 h-6 text-blue-600" /> : <Circle className="w-6 h-6" />}
              </button>

              <button 
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  isExpanded ? "bg-blue-100 text-blue-600" : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                )}
                aria-label={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-gray-100"
            >
              <div className="p-5 bg-gray-50/50 rounded-b-xl">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                  <div className="prose prose-sm text-gray-600 max-w-none">
                    <p className="leading-relaxed whitespace-pre-wrap">{item.description}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
