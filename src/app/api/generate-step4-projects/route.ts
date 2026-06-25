import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStep4Projects } from "@/lib/nvidia";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { validateAndNormalizeProject, normalizeFirestoreData } from "@/lib/normalize";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  sessionId: z.string().min(1, "Session ID is required"),
  targetRole: z.string().min(1, "Target role is required"),
  currentSkills: z.array(z.string()),
  experienceLevel: z.string().min(1, "Experience level is required"),
});

export async function POST(req: Request) {
  try {
    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { error: "Firebase Admin unavailable" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const validationResult = RequestSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid request body", details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const { userId, sessionId, targetRole, currentSkills, experienceLevel } = validationResult.data;

    // Call NVIDIA AI for Step 4
    const projectsData = await generateStep4Projects(targetRole, currentSkills, experienceLevel);

    const baseData = {
      userId,
      sessionId,
      targetRole,
      experienceLevel,
      currentSkills,
    };

    // projects (Save each project individually)
    for (const project of projectsData.projects) {
      const safeProject = validateAndNormalizeProject(project);
      
      if (!safeProject) {
        console.warn(`[Step 4] Skipping invalid project.`);
        continue;
      }

      await adminDb.collection("projects").add(normalizeFirestoreData({
        ...baseData,
        ...safeProject,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }));
    }

    return NextResponse.json(
      { message: "Step 4 completed successfully" },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Error in /api/generate-step4-projects:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate projects" },
      { status: 500 }
    );
  }
}
