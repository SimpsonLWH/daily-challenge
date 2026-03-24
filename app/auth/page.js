import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AuthForms } from "@/app/components/AuthForms";

export const metadata = {
  title: "Sign in | Pushup Circles",
};

export default async function AuthPage({ searchParams }) {
  const query = await searchParams;
  const redirectTo = query?.redirect || "/dashboard";
  const user = await getSessionUser();
  if (user) {
    redirect(redirectTo);
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="mb-3 text-4xl font-black">Join the Pushup Circles</h1>
      <p className="mb-8 text-black/70">
        Use username and password to track reps, debt, and receipts.
      </p>
      <AuthForms />
    </main>
  );
}
