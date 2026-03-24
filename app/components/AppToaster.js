"use client";

import { Toaster } from "react-hot-toast";

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3200,
        style: {
          background: "#16161a",
          color: "#ffffff",
          border: "1px solid rgba(255,255,255,0.16)",
          borderRadius: "12px",
        },
        success: {
          iconTheme: {
            primary: "#2cb67d",
            secondary: "#ffffff",
          },
        },
        error: {
          iconTheme: {
            primary: "#ef4444",
            secondary: "#ffffff",
          },
        },
      }}
    />
  );
}
