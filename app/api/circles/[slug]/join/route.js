import { requireSessionUser } from "@/lib/auth";
import { getCircleBySlug, joinCircle } from "@/lib/circles";
import { createCircleNotification } from "@/lib/notifications";

export async function POST(request, { params }) {
  try {
    const user = await requireSessionUser();
    const { slug } = await params;

    const body = await request.json();
    const joinToken = body?.joinToken;

    if (!joinToken) {
      return Response.json({ error: "Missing join token." }, { status: 400 });
    }

    const circle = await getCircleBySlug(slug);
    if (!circle) {
      return Response.json({ error: "Circle not found." }, { status: 404 });
    }

    await joinCircle({ circle, userId: user._id, joinToken });
    await createCircleNotification({
      circleId: circle._id,
      actorId: user._id,
      type: "member_joined",
      message: `${user.displayName} joined the circle.`,
      metadata: {
        slug: circle.slug,
      },
      dedupeKey: `member_joined:${String(user._id)}:${String(circle._id)}`,
    });
    return Response.json({ ok: true, slug: circle.slug });
  } catch (error) {
    return Response.json(
      { error: error.message || "Unable to join." },
      { status: 400 },
    );
  }
}
