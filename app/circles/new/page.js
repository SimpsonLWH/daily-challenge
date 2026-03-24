import { requireSessionUser } from "@/lib/auth";
import { CreateCircleForm } from "@/app/components/CreateCircleForm";

export const metadata = {
  title: "Create Circle | Pushup Circles",
};

export default async function NewCirclePage() {
  await requireSessionUser();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-2 text-3xl font-black">Create a circle</h1>
      <p className="mb-6 text-black/70">
        Set the challenge rules and invite your crew.
      </p>
      <CreateCircleForm />
    </main>
  );
}
