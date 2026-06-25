/* eslint-disable @typescript-eslint/no-explicit-any */

import { z } from "zod";
const ProjectSchema = z.object({
  title: z.string(),
  difficulty: z.string().optional(),
  description: z.string(),
  duration: z.string().optional(),
  objective: z.string().optional(),
  problemStatement: z.string().optional(),
  realWorldUse: z.string().optional(),
  resumeImpact: z.string().optional(),
  portfolioImpact: z.string().optional(),
  githubReadme: z.string().optional(),
  folderStructure: z.string().optional(),
  techStack: z.array(z.string()).optional(),
  libraries: z.array(z.string()).optional(),
  apis: z.array(z.string()).optional(),
  database: z.string().optional(),
  deployment: z.string().optional(),
  features: z.array(z.string()).optional(),
  advancedFeatures: z.array(z.string()).optional(),
  stretchGoals: z.array(z.string()).optional(),
  deliverables: z.array(z.string()).optional(),
  skillsLearned: z.array(z.string()).optional(),
  learningObjectives: z.array(z.string()).optional(),
  stepByStepImplementation: z.array(z.string()).optional(),
  milestones: z.array(z.string()).optional(),
  testingChecklist: z.array(z.string()).optional(),
  deploymentChecklist: z.array(z.string()).optional(),
});

/**
 * Recursively removes undefined values from objects and arrays.
 * Firestore throws errors if undefined is passed.
 * We replace top-level undefined with null or omit them.
 */
export function normalizeFirestoreData(obj: any): any {
  if (obj === undefined) return null;
  if (obj === null) return null;
  
  if (Array.isArray(obj)) {
    return obj
      .map(item => normalizeFirestoreData(item))
      .filter(item => item !== undefined && item !== null);
  }
  
  if (typeof obj === "object" && !(obj instanceof Date)) {
    const newObj: any = {};
    for (const key in obj) {
      if (obj[key] === undefined) {
        // Omitting the key entirely prevents the Firestore "undefined" error.
        continue;
      }
      const val = normalizeFirestoreData(obj[key]);
      if (val !== undefined) {
        newObj[key] = val;
      }
    }
    return newObj;
  }
  
  return obj;
}

/**
 * Normalizes a project by injecting sensible defaults for missing fields.
 */
export function normalizeProject(project: any): any {
  const p = { ...project };

  p.title = p.title || "Untitled Project";
  p.description = p.description || "";
  p.difficulty = p.difficulty || "Intermediate";
  
  if (!p.duration) {
    const diff = p.difficulty.toLowerCase();
    if (diff.includes("beginner")) {
      p.duration = "1-2 weeks";
    } else if (diff.includes("advanced")) {
      p.duration = "4-8 weeks";
    } else {
      p.duration = "2-4 weeks";
    }
  }

  p.techStack = p.techStack || [];
  p.features = p.features || [];
  p.deliverables = p.deliverables || [];
  p.skillsLearned = p.skillsLearned || [];
  p.githubRequirements = p.githubRequirements || [];
  p.resources = p.resources || [];
  p.objective = p.objective || "";
  p.problemStatement = p.problemStatement || "";
  p.realWorldUse = p.realWorldUse || "";
  p.resumeImpact = p.resumeImpact || "";
  p.portfolioImpact = p.portfolioImpact || "";
  p.githubReadme = p.githubReadme || "";
  p.folderStructure = p.folderStructure || "";
  p.libraries = p.libraries || [];
  p.apis = p.apis || [];
  p.database = p.database || "";
  p.deployment = p.deployment || "";
  p.advancedFeatures = p.advancedFeatures || [];
  p.stretchGoals = p.stretchGoals || [];
  p.learningObjectives = p.learningObjectives || [];
  p.stepByStepImplementation = p.stepByStepImplementation || [];
  p.milestones = p.milestones || [];
  p.testingChecklist = p.testingChecklist || [];
  p.deploymentChecklist = p.deploymentChecklist || [];

  return p;
}

/**
 * Validates a normalized project against Zod.
 * Logs and returns null if it still fails.
 */
export function validateAndNormalizeProject(project: any): any | null {
  const normalized = normalizeProject(project);
  const validated = ProjectSchema.safeParse(normalized);
  
  if (!validated.success) {
    console.error(`\n[Project Validation Failed] Title: "${project.title || 'Unknown'}"`);
    console.error(`Missing/Invalid fields:`, validated.error.issues.map((i: any) => i.path.join(".")).join(", "));
    console.log(`Normalized Attempt:`, JSON.stringify(normalized, null, 2));
    return null;
  }
  
  return normalizeFirestoreData(validated.data);


}
