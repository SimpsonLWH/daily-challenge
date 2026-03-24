import { requireSessionUser } from "@/lib/auth";
import { getCircleBySlug, isMember } from "@/lib/circles";
import { getCircleStats } from "@/lib/stats";

export async function GET(_request, { params }) {
  const user = await requireSessionUser();
  const { slug } = await params;

  const circle = await getCircleBySlug(slug);
  if (!circle) {
    return Response.json({ error: "Circle not found." }, { status: 404 });
  }

  const member = await isMember({ circleId: circle._id, userId: user._id });
  if (!member) {
    return Response.json({ error: "Forbidden." }, { status: 403 });
  }

  const stats = await getCircleStats(circle);

  return Response.json({
    circle: {
      id: String(circle._id),
      name: circle.name,
      slug: circle.slug,
      circleCode: circle.circleCode,
      dailyTarget: circle.dailyTarget,
      durationDays: circle.durationDays,
      startDate: circle.startDate,
    },
    stats,
  });
}
