"use client";

import { useEffect, useState } from "react";
import {
  ArrowSquareOut,
  ArrowsClockwise,
  DownloadSimple,
  FileDoc,
  FilePdf,
  FileText,
  X,
} from "@phosphor-icons/react";

export interface AdminDocPreviewItem {
  title: string;
  documentUrl: string;
  documentName?: string | null;
  documentMimeType?: string | null;
}

type DocKind = "image" | "pdf" | "docx" | "text" | "office" | "other";

function detectKind(doc: AdminDocPreviewItem): DocKind {
  const mime = (doc.documentMimeType || "").toLowerCase();
  const lowerUrl = doc.documentUrl.toLowerCase();
  const lowerName = (doc.documentName || "").toLowerCase();

  if (
    mime.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif)(\?|$)/.test(lowerUrl) ||
    /\.(png|jpe?g|webp|gif)$/.test(lowerName)
  ) {
    return "image";
  }
  if (
    mime.includes("pdf") ||
    /\.pdf(\?|$)/.test(lowerUrl) ||
    lowerName.endsWith(".pdf")
  ) {
    return "pdf";
  }
  if (
    mime.includes(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ) ||
    /\.docx(\?|$)/.test(lowerUrl) ||
    lowerName.endsWith(".docx")
  ) {
    return "docx";
  }
  if (
    mime.startsWith("text/") ||
    /\.(txt|csv|md|log)(\?|$)/.test(lowerUrl) ||
    /\.(txt|csv|md|log)$/.test(lowerName)
  ) {
    return "text";
  }
  if (
    mime.includes("msword") ||
    mime.includes("powerpoint") ||
    mime.includes("presentation") ||
    mime.includes("excel") ||
    mime.includes("spreadsheet") ||
    /\.(doc|ppt|pptx|xls|xlsx|odt|rtf)(\?|$)/.test(lowerUrl) ||
    /\.(doc|ppt|pptx|xls|xlsx|odt|rtf)$/.test(lowerName)
  ) {
    return "office";
  }
  return "other";
}

function sanitizeMammothHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, "text/html");

  parsed
    .querySelectorAll("script, style, iframe, object, embed, link, meta, base, form")
    .forEach((node) => node.remove());

  parsed.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith("on") || name === "srcdoc") {
        el.removeAttribute(attr.name);
        continue;
      }
      if (
        (name === "href" || name === "src" || name === "xlink:href") &&
        (val.startsWith("javascript:") ||
          val.startsWith("vbscript:") ||
          val.startsWith("data:text/html"))
      ) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === "A" && el.getAttribute("href")) {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  });

  return parsed.body.innerHTML;
}

export function TopicDocPreviewModal({
  doc,
  isAm = false,
  onClose,
}: {
  doc: AdminDocPreviewItem | null;
  isAm?: boolean;
  onClose: () => void;
}) {
  const [renderedHtml, setRenderedHtml] = useState<string | null>(null);
  const [renderedText, setRenderedText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

  const kind = doc ? detectKind(doc) : "other";

  useEffect(() => {
    setRenderedHtml(null);
    setRenderedText(null);
    setLoadError(null);
    if (!doc || (kind !== "docx" && kind !== "text")) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(doc.documentUrl, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (kind === "docx") {
          const [buffer, mammothMod] = await Promise.all([
            res.arrayBuffer(),
            import("mammoth/mammoth.browser.min.js"),
          ]);
          const mammoth =
            typeof mammothMod.convertToHtml === "function"
              ? mammothMod
              : mammothMod.default;
          const out = await mammoth.convertToHtml({ arrayBuffer: buffer });
          if (!controller.signal.aborted) {
            setRenderedHtml(sanitizeMammothHtml(out.value || ""));
          }
        } else {
          const txt = await res.text();
          if (!controller.signal.aborted) {
            setRenderedText(txt);
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(err instanceof Error ? err.message : "Failed to load");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [doc, kind, retrySeed]);

  if (!doc) return null;

  const officeUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(doc.documentUrl)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl max-w-3xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl border border-slate-200/80 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#005894] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0077BE] border border-white/20 flex items-center justify-center shrink-0">
              {kind === "pdf" ? (
                <FilePdf size={18} weight="fill" />
              ) : kind === "docx" || kind === "office" ? (
                <FileDoc size={18} weight="fill" />
              ) : (
                <FileText size={18} weight="fill" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-sky-100/80 truncate">
                {isAm ? "የውይይት ሰነድ መመልከቻ" : "Inline Topic Document Viewer"}
              </div>
              <h3 className="text-sm sm:text-base font-medium truncate font-heading">
                {doc.documentName || doc.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 transition-colors"
            aria-label="Close"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="flex-1 min-h-0 bg-[#F4F8FC] overflow-auto flex flex-col">
          {kind === "image" ? (
            <div className="p-3 sm:p-4 flex items-center justify-center flex-1">
              <img
                src={doc.documentUrl}
                alt={doc.documentName || doc.title}
                className="max-w-full max-h-[62dvh] rounded-xl border border-slate-200 shadow-xs object-contain bg-white"
              />
            </div>
          ) : kind === "docx" ? (
            <div className="p-3 sm:p-5 flex-1">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-14 text-xs text-slate-600">
                  <span className="w-4 h-4 border-2 border-slate-300 border-t-[#0077BE] rounded-full animate-spin" />
                  <span>{isAm ? "ሰነዱን በመክፈት ላይ..." : "Opening Word document..."}</span>
                </div>
              ) : loadError ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-900">
                    <span>
                      {isAm
                        ? "በቀጥታ መክፈት ስላልተቻለ በመስመር ላይ መመልከቻ ቀርቧል።"
                        : "Falling back to web embed viewer."}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRetrySeed((s) => s + 1)}
                      className="inline-flex items-center gap-1 underline font-medium"
                    >
                      <ArrowsClockwise size={12} weight="bold" />
                      <span>{isAm ? "እንደገና ሞክር" : "Retry"}</span>
                    </button>
                  </div>
                  <iframe
                    src={officeUrl}
                    title={doc.documentName || doc.title}
                    className="w-full min-h-[320px] sm:min-h-[420px] border-0 bg-white rounded-xl"
                  />
                </div>
              ) : (
                <article
                  className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 sm:p-6 text-sm text-slate-800 leading-relaxed break-words max-w-full [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-slate-900 [&_h1]:mb-3 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-slate-900 [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_li]:mb-1 [&_a]:text-[#0077BE] [&_a]:underline [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_table]:block [&_table]:overflow-x-auto [&_th]:bg-slate-100 [&_th]:border [&_th]:border-slate-200 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:text-xs [&_td]:border [&_td]:border-slate-200 [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:text-xs"
                  dangerouslySetInnerHTML={{ __html: renderedHtml || "" }}
                />
              )}
            </div>
          ) : kind === "text" ? (
            <div className="p-3 sm:p-5 flex-1">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-14 text-xs text-slate-600">
                  <span className="w-4 h-4 border-2 border-slate-300 border-t-[#0077BE] rounded-full animate-spin" />
                  <span>{isAm ? "በመጫን ላይ..." : "Loading document..."}</span>
                </div>
              ) : loadError ? (
                <iframe
                  src={doc.documentUrl}
                  title={doc.documentName || doc.title}
                  className="w-full min-h-[320px] sm:min-h-[420px] border-0 bg-white rounded-xl"
                />
              ) : (
                <pre className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 sm:p-5 text-xs sm:text-sm text-slate-800 font-sans whitespace-pre-wrap break-words leading-relaxed">
                  {renderedText ?? ""}
                </pre>
              )}
            </div>
          ) : kind === "pdf" ? (
            <iframe
              src={doc.documentUrl}
              title={doc.documentName || doc.title}
              className="w-full flex-1 min-h-[320px] sm:min-h-[460px] border-0 bg-white"
            />
          ) : (
            <iframe
              src={officeUrl}
              title={doc.documentName || doc.title}
              className="w-full flex-1 min-h-[320px] sm:min-h-[460px] border-0 bg-white"
            />
          )}
        </div>

        <div className="p-3.5 sm:p-4 bg-white border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="text-xs text-slate-500 truncate min-w-0">
            {doc.title}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={doc.documentUrl}
              download={doc.documentName || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <DownloadSimple size={14} weight="bold" />
              <span>{isAm ? "አውርድ" : "Download"}</span>
            </a>
            <a
              href={doc.documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none h-9 px-3.5 rounded-lg bg-[#0077BE] hover:bg-[#005F99] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ArrowSquareOut size={14} weight="bold" />
              <span>{isAm ? "በአዲስ መስኮት ክፈት" : "Open Tab"}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
