import { jsonrepair } from "jsonrepair";
/* eslint-disable @typescript-eslint/no-explicit-any */
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY || "dummy_key_for_build",
});

// ==========================================
// Utility Functions
// ==========================================

function cleanJsonResponse(response: string): string {
  let cleaned = response.trim();
  
  if (cleaned.startsWith("```")) {
    const lines = cleaned.split("\n");
    if (lines[0].startsWith("```")) lines.shift();
    if (lines[lines.length - 1].startsWith("```")) lines.pop();
    cleaned = lines.join("\n").trim();
  }
  
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  
  let isArray = false;
  let isObject = false;
  
  if (firstBrace !== -1 && lastBrace !== -1) isObject = true;
  if (firstBracket !== -1 && lastBracket !== -1) isArray = true;
  
  if (isObject && isArray) {
    if (firstBrace < firstBracket) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    } else {
      cleaned = cleaned.substring(firstBracket, lastBracket + 1);
    }
  } else if (isObject) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  } else if (isArray) {
    cleaned = cleaned.substring(firstBracket, lastBracket + 1);
  }
  
  return cleaned.trim();
}

function repairJson(jsonStr: string): string {
  let repaired = jsonStr.trim();
  if (!repaired.endsWith("}") && !repaired.endsWith("]")) {
    if (repaired.lastIndexOf("}") > repaired.lastIndexOf("]")) {
      repaired += "}";
    } else {
      repaired += "]";
    }
  }
  return repaired;
}

// ==========================================
// Model Validation
// ==========================================

let cachedAvailableModels: string[] | null = null;

async function getAvailableModels(): Promise<string[]> {
  if (cachedAvailableModels) return cachedAvailableModels;
  try {
    const response = await fetch("https://integrate.api.nvidia.com/v1/models", {
      headers: { "Authorization": `Bearer ${process.env.NVIDIA_API_KEY}` }
    });
    if (response.ok) {
      const data = await response.json();
      cachedAvailableModels = data.data.map((m: { id: string }) => m.id);
      return cachedAvailableModels || [];
    }
    return [];
  } catch (error) {
    console.error("Failed to fetch available models:", error);
    return [];
  }
}

// ==========================================
// Core AI Caller
// ==========================================

async function fetchAndParse<T>(prompt: string, jsonTemplate: string, stepName: string): Promise<T> {
  const preferredModels = [
    "meta/llama-3.1-8b-instruct",
    "meta/llama-3.1-70b-instruct",
    "google/gemma-3-27b-it",
    "mistralai/mixtral-8x7b-instruct-v0.1"
  ];
  
  if (!process.env.NVIDIA_API_KEY) {
    throw new Error("NVIDIA_API_KEY is not set. Please set it in your environment variables.");
  }

  const availableModels = await getAvailableModels();
  
  let modelsToTry = preferredModels;
  if (availableModels.length > 0) {
    if (!availableModels.includes("google/gemma-3-27b-it") && availableModels.includes("google/gemma-2-27b-it")) {
      preferredModels[2] = "google/gemma-2-27b-it";
    }
    modelsToTry = preferredModels.filter(m => availableModels.includes(m));
  }
  
  if (modelsToTry.length === 0) modelsToTry = preferredModels;

  const strictSystemMessage = `You are an expert career counselor. 
CRITICAL INSTRUCTION: You must output ONLY valid JSON matching this exact structure:
${jsonTemplate}
No markdown formatting. No explanations. No prose. Output raw JSON only.`;

  let lastError: Error | null = null;
  let finalRawContent: string | null = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    let retries = 0;
    let schemaRetryPrompt = "";
    
    while (retries < 2) {
      const startTime = Date.now();
      try {
        const currentPrompt = schemaRetryPrompt ? `${prompt}\n\n${schemaRetryPrompt}` : prompt;
        
        const response = await openai.chat.completions.create({
          model: model,
          messages: [
            { role: "system", content: strictSystemMessage },
            { role: "user", content: currentPrompt }
          ],
          max_tokens: 1000,
          temperature: 0.1, 
        }, {
          timeout: 60000,
        });
        
        const executionTime = Date.now() - startTime;
        const promptTokens = response.usage?.prompt_tokens || 0;
        const completionTokens = response.usage?.completion_tokens || 0;
        const content = response.choices[0]?.message?.content;
        
        if (!content) throw new Error(`Model ${model} returned empty content.`);
        
        finalRawContent = content;

        const cleaned = cleanJsonResponse(content);
        let parsed: any;
        
        try {
          parsed = JSON.parse(cleaned);
        } catch { 
          const repaired = repairJson(cleaned);
          parsed = JSON.parse(repaired);
        }

        console.log(`[${stepName}] Model: ${model} | Duration: ${executionTime}ms | Prompt size: ${promptTokens} | Output size: ${completionTokens} | Validation: SUCCESS`);
        return parsed as T;
        
      } catch (error: unknown) {
        const err = error as { status?: number, name?: string, message?: string };
        const executionTime = Date.now() - startTime;
        
        const isRetryable = err.name === "SyntaxError" || 
                            [408, 429, 500, 502, 503, 504].includes(err.status as number) || 
                            err.name === "TimeoutError" || 
                            err.name === "FetchError" ||
                            (err.message && err.message.includes("JSON"));
                            
        lastError = new Error(`Model ${model} failed: ${err.message}`);
        
        console.error(`[${stepName}] Model: ${model} | Duration: ${executionTime}ms | Validation: FAILED | Error: ${err.message}`);

        if (isRetryable && retries < 1) { 
          retries++;
          schemaRetryPrompt = `Your previous output was invalid JSON. Ensure the JSON is strictly formatted and follows the template. Output ONLY JSON.`;
          continue;
        }
        break; 
      }
    }
  }
  
  if (finalRawContent) {
    console.error(`\n================ FINAL FAILED RAW RESPONSE ================`);
    console.error(finalRawContent);
    console.error(`===========================================================`);
  }
  throw new Error(`All configured NVIDIA models failed. Last error: ${lastError?.message || "Unknown"}`);
}

// ==========================================
// Health Check
// ==========================================

export async function checkNvidiaHealth() {
  return fetchAndParse<any>(
    "Return exactly this JSON: {\"status\": \"ok\"}",
    "{\"status\": \"string\"}",
    "Health Check"
  );
}

// ==========================================
// Sequenced Generator Functions
// ==========================================

export async function generateStep1Roadmap(targetRole: string, currentSkills: string[], experienceLevel: string) {
  const ctx = `Role: ${targetRole}\nSkills: ${currentSkills.join(", ") || "None"}\nLevel: ${experienceLevel}`;
  const template = `{
  "overview": {
    "professionalTitle": "string",
    "careerSummary": "string",
    "expectedSalaryRange": "string",
    "jobOutlook": "string",
    "estimatedCompletionTime": "string",
    "requiredCertifications": ["string"]
  },
  "phases": [
    {
      "title": "string",
      "description": "string",
      "duration": "string",
      "skills": ["string"]
    }
  ]
}`;
  return fetchAndParse<any>(
    `${ctx}\nTask: Generate a roadmap. Return EXACTLY 4 roadmap phases.`,
    template,
    "Step 1: Roadmap"
  );
}

export async function generateStep2SkillGap(targetRole: string, currentSkills: string[], experienceLevel: string) {
  const ctx = `Role: ${targetRole}\nSkills: ${currentSkills.join(", ") || "None"}\nLevel: ${experienceLevel}`;
  const template = `{
  "currentStrengths": ["string"],
  "missingSkills": ["string"],
  "prioritySkills": ["string"],
  "roadmapScore": 85,
  "technicalSkills": [
    {
      "name": "string",
      "importance": "High"
    }
  ]
}`;
  return fetchAndParse<any>(
    `${ctx}\nTask: Generate a skill gap analysis. Include exactly 5 strengths and exactly 8 missing skills.`,
    template,
    "Step 2: Skill Gap"
  );
}

export async function generateStep3LearningPlan(targetRole: string, currentSkills: string[], experienceLevel: string) {
  const ctx = `Role: ${targetRole}\nSkills: ${currentSkills.join(", ") || "None"}\nLevel: ${experienceLevel}`;
  const template = `{
  "weeks": [
    {
      "weekNumber": 1,
      "goal": "string",
      "estimatedHours": 10,
      "weeklyProject": "string"
    }
  ]
}`;
  return fetchAndParse<any>(
    `${ctx}\nTask: Generate an 8-week learning plan (exactly 8 weeks). Do not include daily schedules.`,
    template,
    "Step 3: Learning Plan"
  );
}

export async function generateStep4Projects(targetRole: string, currentSkills: string[], experienceLevel: string) {
  const ctx = `Role: ${targetRole}\nSkills: ${currentSkills.join(", ") || "None"}\nLevel: ${experienceLevel}`;
  const template = `{
  "projects": [
    {
      "title": "string",
      "difficulty": "Intermediate",
      "description": "string",
      "techStack": ["string"],
      "learningObjectives": ["string"]
    }
  ]
}`;
  return fetchAndParse<any>(
    `${ctx}\nTask: Generate exactly 5 portfolio projects.`,
    template,
    "Step 4: Projects"
  );
}


async function fetchInterviewAndParse<T>(prompt: string, jsonTemplate: string, stepName: string): Promise<T> {
  const model = "meta/llama-3.1-8b-instruct";
  let retries = 0;
  let schemaRetryPrompt = "";
  
  const strictSystemMessage = `You are an expert career counselor. 
CRITICAL INSTRUCTION: You must output ONLY valid JSON matching this exact structure:
${jsonTemplate}
No markdown formatting. No explanations. No prose. Output raw JSON only.`;

  while (retries < 2) {
    const startTime = Date.now();
    try {
      const currentPrompt = schemaRetryPrompt ? `${prompt}\n\n${schemaRetryPrompt}` : prompt;
      
      const response = await openai.chat.completions.create({
        model,
        messages: [
          { role: "system", content: strictSystemMessage },
          { role: "user", content: currentPrompt }
        ],
        max_tokens: 700,
        temperature: 0.1, 
      }, { timeout: 60000 });
      
      const executionTime = Date.now() - startTime;
      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Empty content returned.");

      const cleaned = cleanJsonResponse(content);
      let parsed: any;
      let repairApplied = false;
      
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        // Attempt automatic repair
        repairApplied = true;
        try {
          const repaired = jsonrepair(cleaned);
          parsed = JSON.parse(repaired);
        } catch {
          // fallback to manual repair if jsonrepair fails
          parsed = JSON.parse(repairJson(cleaned));
        }
      }

      console.log(`[${stepName}] Model: ${model} | Duration: ${executionTime}ms | Output length: ${content.length} | Repair applied: ${repairApplied} | Validation: SUCCESS`);
      return parsed as T;
      
    } catch (err: any) {
      const executionTime = Date.now() - startTime;
      console.error(`[${stepName}] Model: ${model} | Duration: ${executionTime}ms | Validation: FAILED | Error: ${err.message}`);

      if (retries < 1) { 
        retries++;
        schemaRetryPrompt = "Your previous response contained invalid JSON. Return ONLY valid JSON.";
        continue;
      }
      throw new Error(`Interview Prep failed after retries: ${err.message}`);
    }
  }
  throw new Error("Interview Prep failed.");
}

export async function generateInterviewTechnical(targetRole: string, currentSkills: string[], experienceLevel: string) {
  const ctx = `Role: ${targetRole}\nSkills: ${currentSkills.join(", ") || "None"}\nLevel: ${experienceLevel}`;
  const template = `{
  "questions": [
    {
      "question": "string",
      "expectedAnswer": "string",
      "difficulty": "Intermediate"
    }
  ]
}`;
  return fetchInterviewAndParse<any>(
    `${ctx}\nTask: Generate exactly 10 technical interview questions with short answers and difficulty.`,
    template,
    "Interview: Technical"
  );
}

export async function generateInterviewBehavioral(targetRole: string, currentSkills: string[], experienceLevel: string) {
  const ctx = `Role: ${targetRole}\nSkills: ${currentSkills.join(", ") || "None"}\nLevel: ${experienceLevel}`;
  const template = `{
  "questions": [
    {
      "question": "string",
      "expectedAnswer": "string"
    }
  ]
}`;
  return fetchInterviewAndParse<any>(
    `${ctx}\nTask: Generate exactly 5 behavioral interview questions with a STAR-style sample answer.`,
    template,
    "Interview: Behavioral"
  );
}

