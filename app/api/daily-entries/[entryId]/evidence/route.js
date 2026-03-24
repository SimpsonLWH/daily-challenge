import mongoose from "mongoose";
import { requireSessionUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { DailyEntry } from "@/lib/models/DailyEntry";
import { Evidence } from "@/lib/models/Evidence";
import { isMember } from "@/lib/circles";
import { createCircleNotification } from "@/lib/notifications";
import { evidenceSchema } from "@/lib/validators";

export async function POST(request, { params }) {
  try {
    const user = await requireSessionUser();
    const { entryId } = await params;

    if (!mongoose.Types.ObjectId.isValid(entryId)) {
      return Response.json({ error: "Invalid entry id." }, { status: 400 });
    }

    await connectToDatabase();

    const entry = await DailyEntry.findById(entryId);
    if (!entry) {
      return Response.json({ error: "Entry not found." }, { status: 404 });
    }

    const member = await isMember({
      circleId: entry.circleId,
      userId: user._id,
    });
    if (!member || String(entry.userId) !== String(user._id)) {
      return Response.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = evidenceSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 },
      );
    }

    const evidence = await Evidence.create({
      dailyEntryId: entry._id,
      ...parsed.data,
    });

    await createCircleNotification({
      circleId: entry.circleId,
      actorId: user._id,
      type: "evidence_added",
      message: `${user.displayName} added evidence for ${entry.date}.`,
      metadata: {
        entryId: String(entry._id),
        type: evidence.type,
      },
    });

    return Response.json({
      id: String(evidence._id),
      type: evidence.type,
      url: evidence.url,
      createdAt: evidence.createdAt,
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Unable to save evidence." },
      { status: 400 },
    );
  }
}
