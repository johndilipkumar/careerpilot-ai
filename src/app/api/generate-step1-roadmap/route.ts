import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStep1Roadmap, checkNvidiaHealth } from "@/lib/nvidia";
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

    // Check API health first
    try {
      await checkNvidiaHealth();
      console.log("NVIDIA API Health Check: OK");
    } catch (healthError: unknown) {
      const hError = healthError as Error;
      console.error("NVIDIA API Health Check Failed:", hError.message);
      throw new Error(`NVIDIA API Health Check Failed: ${hError.message}`);
    }

    // Call NVIDIA AI for Step 1
    const roadmapData = await generateStep1Roadmap(targetRole, currentSkills, experienceLevel);

    const baseData = {
      userId,
      sessionId,
      targetRole,
      experienceLevel,
      currentSkills,
    };

    // 1. careerSessions
    await adminDb.collection("careerSessions").doc(sessionId).set({
      ...baseData,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    // 2. roadmaps
    await adminDb.collection("roadmaps").add(normalizeFirestoreData({
      ...baseData,
      plan: { phases: roadmapData.phases },
      overview: roadmapData.overview,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }));

    return NextResponse.json(
      { message: "Step 1 completed successfully", sessionId },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Error in /api/generate-step1-roadmap:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate roadmap" },
      { status: 500 }
    );
  }
}

