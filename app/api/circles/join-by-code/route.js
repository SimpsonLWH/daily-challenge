import { requireSessionUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Circle } from "@/lib/models/Circle";
import { joinCircle } from "@/lib/circles";
import { createCircleNotification } from "@/lib/notifications";
import { z } from "zod";

const joinByCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{6,20}$/, "Enter a valid circle code."),
});

export async function POST(request) {
  try {
    const user = await requireSessionUser();
    const body = await request.json();
    const parsed = joinByCodeSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid circle code." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const circle = await Circle.findOne({ circleCode: parsed.data.code });

    if (!circle) {
      return Response.json(
        { error: "Circle code not found." },
        { status: 404 },
      );
    }

    await joinCircle({
      circle,
      userId: user._id,
      joinToken: circle.joinToken,
    });

    await createCircleNotification({
      circleId: circle._id,
      actorId: user._id,
      type: "member_joined",
      message: `${user.displayName} joined the circle.`,
      metadata: {
        slug: circle.slug,
        via: "circle_code",
      },
      dedupeKey: `member_joined:${String(user._id)}:${String(circle._id)}`,
    });

    return Response.json({ ok: true, slug: circle.slug });
  } catch (error) {
    return Response.json(
      { error: error.message || "Unable to join circle." },
      { status: 400 },
    );
  }
}
