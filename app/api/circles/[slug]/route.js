import { getSessionUser } from "@/lib/auth";
import { getCircleBySlug, isMember } from "@/lib/circles";

export async function GET(_request, { params }) {
  const { slug } = await params;
  const circle = await getCircleBySlug(slug);

  if (!circle) {
    return Response.json({ error: "Circle not found." }, { status: 404 });
  }

  const user = await getSessionUser();
  const member = user
    ? await isMember({ circleId: circle._id, userId: user._id })
    : false;

  return Response.json({
    circle: {
      id: String(circle._id),
      name: circle.name,
      slug: circle.slug,
      circleCode: circle.circleCode,
      startDate: circle.startDate,
      durationDays: circle.durationDays,
      dailyTarget: circle.dailyTarget,
    },
    member,
    signedIn: Boolean(user),
  });
}
