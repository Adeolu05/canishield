"use client";

// "Share the countdown" on /nu8: live PNG cards in three shapes plus one-tap sharing.
// The card and link URLs carry the blocks-left key, so every share gets a fresh image
// even on sites that cache link previews by URL.
import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Download, Link2, Share2 } from "lucide-react";
import { XMark } from "./share";
import { CARD_FORMATS, type CardFormat } from "@/lib/card-formats";

const FORMAT_IDS = Object.keys(CARD_FORMATS) as CardFormat[];

const noop = () => () => {};
const useCanShare = () => useSyncExternalStore(noop, () => typeof navigator !== "undefined" && typeof navigator.share === "function", () => false);

export function Nu8Share({ siteUrl, cardKey, text }: { siteUrl: string; cardKey: string; text: string }) {
  const [format, setFormat] = useState<CardFormat>("wide");
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const canShare = useCanShare();

  const key = encodeURIComponent(cardKey);
  const pageUrl = `${siteUrl}/nu8?b=${key}`;
  const cardPath = `/nu8/card?f=${format}&b=${key}`;
  const fileName = `zcash-nu8-${format}.png`;
  const e = encodeURIComponent;
  const links = [
    { label: "Post on X", href: `https://x.com/intent/post?text=${e(text)}&url=${e(pageUrl)}`, icon: <XMark className="size-3.5" /> },
    { label: "WhatsApp", href: `https://wa.me/?text=${e(`${text} ${pageUrl}`)}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${e(pageUrl)}&text=${e(text)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${e(pageUrl)}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${e(pageUrl)}` },
    { label: "Reddit", href: `https://www.reddit.com/submit?url=${e(pageUrl)}&title=${e(text)}` },
  ];
  const f = CARD_FORMATS[format];
  const btn =
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium transition-colors duration-150 hover:border-line-strong hover:bg-surface-2";

  // Fetch the card ahead of the tap: Safari only allows navigator.share() straight from a click,
  // and waiting for the image inside the click handler uses that permission up.
  const [file, setFile] = useState<{ path: string; file: File } | null>(null);
  useEffect(() => {
    if (!canShare) return;
    let cancelled = false;
    fetch(cardPath)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!cancelled && blob) setFile({ path: cardPath, file: new File([blob], fileName, { type: "image/png" }) });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canShare, cardPath, fileName]);

  async function nativeShare() {
    setSharing(true);
    const ready = file?.path === cardPath ? file.file : null;
    try {
      await navigator.share(ready && navigator.canShare?.({ files: [ready] }) ? { files: [ready], text: `${text} ${pageUrl}` } : { text, url: pageUrl });
    } catch (err) {
      // Refused (not cancelled): share the link alone instead.
      if (err instanceof DOMException && err.name === "NotAllowedError") await navigator.share({ text, url: pageUrl }).catch(() => {});
    } finally {
      setSharing(false);
    }
  }

  return (
    <section id="share" aria-labelledby="share-title" className="grid scroll-mt-24 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Spread the word</p>
          <h2 id="share-title" className="mt-2 text-2xl font-semibold tracking-tight">
            Share the live countdown
          </h2>
          <p className="mt-2 text-muted">These cards are drawn live from our scanner, so the count is current whenever someone opens your post.</p>
        </div>
        <div role="group" aria-label="Card shape" className="inline-flex rounded-lg border border-line bg-surface p-1">
          {FORMAT_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={format === id}
              onClick={() => setFormat(id)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 ${format === id ? "bg-btn text-btn-fg" : "text-muted hover:text-foreground"}`}
            >
              {CARD_FORMATS[id].label}
            </button>
          ))}
        </div>
        <p className="text-xs text-subtle">
          {f.label} card, {f.width}×{f.height}: for {f.use}.
        </p>
        <div className={`overflow-hidden rounded-2xl border border-line bg-[#0b0a08] ${format === "story" ? "mx-auto max-w-[18rem]" : format === "square" ? "max-w-md" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a live PNG from our own route, not a static asset */}
          <img key={cardPath} src={cardPath} loading="lazy" alt={`${f.label} share card: ${text}`} width={f.width} height={f.height} className="block h-auto w-full" />
        </div>
      </div>

      <div className="space-y-4 lg:pt-28">
        {canShare && (
          <button
            type="button"
            onClick={nativeShare}
            disabled={sharing}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105 disabled:opacity-70"
          >
            <Share2 aria-hidden="true" className="size-4" /> {sharing ? "Opening…" : "Share card"}
          </button>
        )}
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Share on">
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={btn}>
              {l.icon}
              {l.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a href={cardPath} download={fileName} className={btn}>
            <Download aria-hidden="true" className="size-4" /> Download PNG
          </a>
          <button
            type="button"
            className={btn}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(pageUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                // Clipboard blocked: the share buttons still carry the link.
              }
            }}
          >
            {copied ? <Check aria-hidden="true" className="size-4 text-ok" /> : <Link2 aria-hidden="true" className="size-4" />}
            <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
          </button>
        </div>
        <p className="text-xs text-subtle">For Instagram, TikTok and status updates, download the Square or Story card and post it with the link.</p>
      </div>
    </section>
  );
}
