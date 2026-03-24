"use client";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export function LogoutButton() {
  const router = useRouter();

  async function onLogout() {
    const loadingToastId = toast.loading("Logging out...");

    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Logged out.", { id: loadingToastId });
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out. Please try again.", {
        id: loadingToastId,
      });
    }
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      className="rounded-lg border border-black/20 px-3 py-1.5 text-sm"
    >
      Log out
    </button>
  );
}
