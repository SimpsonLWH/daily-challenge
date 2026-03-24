import { requireSessionUser } from "@/lib/auth";
import { getCircleBySlug, isMember, upsertTodayEntry } from "@/lib/circles";
import { computeOwedAmount, isGoalCompleteForEntry } from "@/lib/circle-math";
import { createCircleNotification } from "@/lib/notifications";
import { Evidence } from "@/lib/models/Evidence";
import { entrySchema } from "@/lib/validators";

export async function POST(request, { params }) {
  try {
    const user = await requireSessionUser();
    const { slug } = await params;

    const circle = await getCircleBySlug(slug);
    if (!circle) {
      return Response.json({ error: "Circle not found." }, { status: 404 });
    }

    const member = await isMember({ circleId: circle._id, userId: user._id });
    if (!member) {
      return Response.json(
        { error: "Join this circle first." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = entrySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 },
      );
    }

    const entry = await upsertTodayEntry({
      circleId: circle._id,
      userId: user._id,
      ...parsed.data,
    });

    await Evidence.create({
      dailyEntryId: entry._id,
      type: parsed.data.evidenceType,
      url: parsed.data.evidenceUrl,
    });

    const goalComplete = isGoalCompleteForEntry(circle, entry.count);
    const owed = computeOwedAmount(circle, entry.count);

    await createCircleNotification({
      circleId: circle._id,
      actorId: user._id,
      type: goalComplete ? "goal_completed" : "missed_goal",
      message: goalComplete
        ? `${user.displayName} completed today's goal.`
        : `${user.displayName} missed today's goal and owes ${owed.toFixed(2)} ${circle.currencyCode}.`,
      metadata: {
        date: entry.date,
        count: entry.count,
        owed,
        notes: parsed.data.notes || "",
      },
      dedupeKey: `${goalComplete ? "goal_completed" : "missed_goal"}:${String(user._id)}:${entry.date}`,
    });

    return Response.json({
      id: String(entry._id),
      date: entry.date,
      count: entry.count,
      notes: entry.notes,
      goalComplete,
      owed,
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Unable to save entry." },
      { status: 400 },
    );
  }
}
