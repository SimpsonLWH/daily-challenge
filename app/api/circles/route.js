import { requireSessionUser } from "@/lib/auth";
import { Circle } from "@/lib/models/Circle";
import { Membership } from "@/lib/models/Membership";
import { createCircleForUser } from "@/lib/circles";
import { ensureCircleCodes } from "@/lib/circles";
import { createCircleSchema } from "@/lib/validators";
import { connectToDatabase } from "@/lib/db";

export async function GET() {
  const user = await requireSessionUser();
  await connectToDatabase();

  const memberships = await Membership.find({ userId: user._id }).lean();
  const circleIds = memberships.map((m) => m.circleId);
  const circlesRaw = await Circle.find({ _id: { $in: circleIds } })
    .sort({ createdAt: -1 })
    .lean();
  const circles = await ensureCircleCodes(circlesRaw);

  return Response.json({ circles });
}

export async function POST(request) {
  try {
    const user = await requireSessionUser();
    const body = await request.json();
    const parsed = createCircleSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 },
      );
    }

    const circle = await createCircleForUser({
      userId: user._id,
      ...parsed.data,
    });

    return Response.json({
      id: String(circle._id),
      slug: circle.slug,
      joinToken: circle.joinToken,
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Unable to create circle." },
      { status: 400 },
    );
  }
}
