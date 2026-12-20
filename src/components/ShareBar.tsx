"use client";

import { useState } from "react";

export function ShareBar({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const linkCls = "rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-background";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className={linkCls}
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2_000);
        }}
      >
        {copied ? "Link copied" : "Copy share link"}
      </button>
      <a className={linkCls} target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`}>
        Post on X
      </a>
      <a
        className={linkCls}
        target="_blank"
        rel="noopener noreferrer"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`}
      >
        Share on LinkedIn
      </a>
      <span role="status" className="sr-only">
        {copied ? "Link copied to clipboard" : ""}
      </span>
    </div>
  );
}
