import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStep3LearningPlan } from "@/lib/nvidia";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { normalizeFirestoreData } from "@/lib/normalize";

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

    // Call NVIDIA AI for Step 3
    const learningPlanData = await generateStep3LearningPlan(targetRole, currentSkills, experienceLevel);

    const baseData = {
      userId,
      sessionId,
      targetRole,
      experienceLevel,
      currentSkills,
    };

    // learningPlans
    await adminDb.collection("learningPlans").add(normalizeFirestoreData({
      ...baseData,
      plan: learningPlanData,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }));

    return NextResponse.json(
      { message: "Step 3 completed successfully" },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Error in /api/generate-step3-learningplan:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate learning plan" },
      { status: 500 }
    );
  }
}

