"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";

function SubmitButton({ busy, label }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="ink-btn rounded-xl px-4 py-2 font-semibold disabled:opacity-60"
    >
      {busy ? "Please wait..." : label}
    </button>
  );
}

export function AuthForms() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [registerData, setRegisterData] = useState({
    username: "",
    displayName: "",
    password: "",
  });
  const [loginBusy, setLoginBusy] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [registerError, setRegisterError] = useState("");

  async function onLogin(event) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    const loadingToastId = toast.loading("Signing you in...");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(loginData),
      });

      const payload = await response.json();
      if (!response.ok) {
        setLoginError(payload.error || "Login failed.");
        toast.error(payload.error || "Login failed.", { id: loadingToastId });
        return;
      }

      toast.success("Signed in successfully.", { id: loadingToastId });
      router.push(redirectTo);
      router.refresh();
    } catch {
      setLoginError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
    } finally {
      setLoginBusy(false);
    }
  }

  async function onRegister(event) {
    event.preventDefault();
    setRegisterBusy(true);
    setRegisterError("");
    const loadingToastId = toast.loading("Creating account...");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(registerData),
      });

      const payload = await response.json();
      if (!response.ok) {
        setRegisterError(payload.error || "Registration failed.");
        toast.error(payload.error || "Registration failed.", {
          id: loadingToastId,
        });
        return;
      }

      toast.success("Account created. Welcome!", { id: loadingToastId });
      router.push(redirectTo);
      router.refresh();
    } catch {
      setRegisterError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
    } finally {
      setRegisterBusy(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={onLogin}
        className="space-y-4 rounded-2xl border border-black/10 bg-white p-5"
      >
        <h2 className="text-xl font-bold">Sign in</h2>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Username</span>
          <input
            required
            value={loginData.username}
            onChange={(event) =>
              setLoginData((prev) => ({
                ...prev,
                username: event.target.value,
              }))
            }
            className="w-full rounded-lg border border-black/20 bg-white px-3 py-2"
            placeholder="pushup_hero"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Password</span>
          <input
            type="password"
            required
            value={loginData.password}
            onChange={(event) =>
              setLoginData((prev) => ({
                ...prev,
                password: event.target.value,
              }))
            }
            className="w-full rounded-lg border border-black/20 bg-white px-3 py-2"
          />
        </label>
        {loginError ? (
          <p className="text-sm text-red-600">{loginError}</p>
        ) : null}
        <SubmitButton busy={loginBusy} label="Sign in" />
      </form>

      <form
        onSubmit={onRegister}
        className="space-y-4 rounded-2xl border border-black/10 bg-[#fff6dd] p-5"
      >
        <h2 className="text-xl font-bold">Create account</h2>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Display name</span>
          <input
            required
            value={registerData.displayName}
            onChange={(event) =>
              setRegisterData((prev) => ({
                ...prev,
                displayName: event.target.value,
              }))
            }
            className="w-full rounded-lg border border-black/20 bg-white px-3 py-2"
            placeholder="Lewis"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Username</span>
          <input
            required
            value={registerData.username}
            onChange={(event) =>
              setRegisterData((prev) => ({
                ...prev,
                username: event.target.value,
              }))
            }
            className="w-full rounded-lg border border-black/20 bg-white px-3 py-2"
            placeholder="lewis_100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Password</span>
          <input
            type="password"
            required
            minLength={8}
            value={registerData.password}
            onChange={(event) =>
              setRegisterData((prev) => ({
                ...prev,
                password: event.target.value,
              }))
            }
            className="w-full rounded-lg border border-black/20 bg-white px-3 py-2"
          />
        </label>
        {registerError ? (
          <p className="text-sm text-red-600">{registerError}</p>
        ) : null}
        <SubmitButton busy={registerBusy} label="Create account" />
      </form>
    </div>
  );
}
