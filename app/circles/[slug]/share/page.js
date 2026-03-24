import { notFound } from "next/navigation";
import { requireSessionUser } from "@/lib/auth";
import { getCircleBySlug } from "@/lib/circles";
import { ShareInviteClient } from "@/app/components/ShareInviteClient";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const circle = await getCircleBySlug(slug);

  return {
    title: circle ? `Share ${circle.name} | Pushup Circles` : "Share Circle",
  };
}

export default async function SharePage({ params }) {
  await requireSessionUser();
  const { slug } = await params;
  const circle = await getCircleBySlug(slug);

  if (!circle) {
    notFound();
  }

  const inviteUrl = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/c/${circle.slug}?t=${circle.joinToken}`;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-2 text-3xl font-black">
        Invite friends to {circle.name}
      </h1>
      <p className="mb-6 text-black/70">
        Share this link or QR so they can join the circle.
      </p>
      <ShareInviteClient url={inviteUrl} slug={slug} />
    </main>
  );
}
