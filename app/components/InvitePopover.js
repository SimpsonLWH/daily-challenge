"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import toast from "react-hot-toast";

export function InvitePopover({ circleName, circleCode, inviteUrl }) {
  const [open, setOpen] = useState(false);

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("Invite link copied.");
    } catch {
      toast.error("Could not copy invite link.");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-lg border border-black/20 bg-white px-3 py-1.5 text-sm"
      >
        Invite
      </button>

      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-2xl border border-black/15 bg-white p-4 shadow-xl">
          <p className="text-sm font-semibold">Invite to {circleName}</p>
          <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-black/55">
            Code: {circleCode}
          </p>
          <p className="mt-2 break-all text-xs text-black/60">{inviteUrl}</p>

          <div className="mt-3 flex justify-center rounded-lg border border-black/10 p-2">
            <QRCodeSVG value={inviteUrl} size={128} />
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={copyInvite}
              className="ink-btn rounded-lg px-3 py-1.5 text-sm font-medium"
            >
              Copy invite link
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-black/20 px-3 py-1.5 text-sm"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
