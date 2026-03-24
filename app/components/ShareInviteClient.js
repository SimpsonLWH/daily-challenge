"use client";

import { QRCodeSVG } from "qrcode.react";
import Link from "next/link";
import toast from "react-hot-toast";

export function ShareInviteClient({ url, slug }) {
  async function onCopyLink() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Invite link copied.");
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  return (
    <div className="flex flex-col justify-center items-center space-y-4 rounded-2xl border border-black/10 bg-white p-5">
      <p className="text-sm text-black/70 break-all">{url}</p>
      <div className="w-fit rounded-xl border border-black/10 bg-white p-3">
        <QRCodeSVG value={url} size={196} />
      </div>
      <div className="flex">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mr-3 rounded-lg border border-black/20 px-3 py-1.5 text-sm hover:bg-black/5"
        >
          Share on WhatsApp
        </a>
        {/* copy button */}
        <button
          onClick={onCopyLink}
          className="rounded-lg border border-black/20 px-3 py-1.5 text-sm hover:bg-black/5"
        >
          Copy link
        </button>
      </div>

      <div className="mt-2 flex gap-2">
        <Link
          href={`/circles/${slug}`}
          className="rounded-lg border border-black/20 px-3 py-1.5 text-sm hover:bg-black/5"
        >
          Back to circle
        </Link>
        <Link
          href="/dashboard"
          className="rounded-lg border border-black/20 px-3 py-1.5 text-sm hover:bg-black/5"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
