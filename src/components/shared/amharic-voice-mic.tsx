"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";

interface SpeechRecognitionAltLike {
  transcript?: string;
  confidence?: number;
}

interface SpeechRecognitionResLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionAltLike | undefined;
}

interface SpeechRecognitionEvtLike {
  resultIndex?: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResLike | undefined;
  };
}

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEvtLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecCtor = new () => SpeechRecInstance;

function getSpeechCtor(): SpeechRecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function appendAmharicTranscript(current: string, chunk: string): string {
  const clean = chunk.trim().replace(/\s+/g, " ");
  if (!clean) return current;
  const trimmed = current.trimEnd();
  return trimmed ? `${trimmed} ${clean}` : clean;
}

export function useAmharicVoiceInput() {
  const [activeField, setActiveField] = useState<string | null>(null);
  const [interimText, setInterimText] = useState("");
  const recRef = useRef<SpeechRecInstance | null>(null);
  const fieldRef = useRef<string | null>(null);
  const cbRef = useRef<((text: string) => void) | null>(null);
  const lastFinalRef = useRef("");
  const interimRef = useRef("");
  const nextIndexRef = useRef(0);

  const flushInterim = useCallback(() => {
    const pending = interimRef.current.trim();
    interimRef.current = "";
    setInterimText("");
    if (pending && pending !== lastFinalRef.current) {
      lastFinalRef.current = pending;
      cbRef.current?.(pending);
    }
  }, []);

  const stopRecInstance = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // Ignore stop/abort race.
        }
      }
    }
  }, []);

  const stop = useCallback(() => {
    flushInterim();
    fieldRef.current = null;
    cbRef.current = null;
    lastFinalRef.current = "";
    nextIndexRef.current = 0;
    setActiveField(null);
    stopRecInstance();
  }, [flushInterim, stopRecInstance]);

  const cancelInterimAndStop = useCallback(() => {
    interimRef.current = "";
    setInterimText("");
    fieldRef.current = null;
    cbRef.current = null;
    lastFinalRef.current = "";
    nextIndexRef.current = 0;
    setActiveField(null);
    stopRecInstance();
  }, [stopRecInstance]);

  useEffect(() => stop, [stop]);

  const toggleField = useCallback(
    (fieldId: string, onAppend: (chunk: string) => void) => {
      if (fieldRef.current === fieldId) {
        stop();
        return;
      }
      const Ctor = getSpeechCtor();
      if (!Ctor) {
        toast.error(
          "ይህ ብራውዘር የአማርኛ ድምፅ ወደ ጽሑፍ መለያን አይደግፍም (Chrome / Edge ይጠቀሙ)።",
        );
        return;
      }

      stop();
      fieldRef.current = fieldId;
      cbRef.current = onAppend;
      lastFinalRef.current = "";
      interimRef.current = "";
      nextIndexRef.current = 0;
      setActiveField(fieldId);
      setInterimText("");

      const rec = new Ctor();
      rec.lang = "am-ET";
      rec.continuous = false;
      rec.interimResults = true;
      rec.onresult = (event) => {
        if (fieldRef.current !== fieldId) return;
        const finals: string[] = [];
        const interims: string[] = [];
        const startIdx = Math.max(event.resultIndex ?? 0, nextIndexRef.current);
        let sawInterim = false;

        for (let i = startIdx; i < event.results.length; i++) {
          const r = event.results[i];
          const alt = r?.[0];
          const text = (alt?.transcript || "").trim().replace(/\s+/g, " ");
          if (r?.isFinal) {
            if (!sawInterim) {
              nextIndexRef.current = i + 1;
            }
            if (!text || text === lastFinalRef.current) continue;
            lastFinalRef.current = text;
            finals.push(text);
          } else {
            sawInterim = true;
            if (text) interims.push(text);
          }
        }
        const nextInterim = interims.join(" ").trim();
        interimRef.current = nextInterim;
        setInterimText(nextInterim);
        const joined = finals.join(" ").trim();
        if (joined) cbRef.current?.(joined);
      };
      rec.onerror = (e) => {
        const err = e?.error || "";
        if (err === "aborted" || err === "no-speech") return;
        toast.error(
          err === "not-allowed"
            ? "እባክዎ የማይክሮፎን ፈቃድ ይፍቀዱ።"
            : "በአማርኛ ድምፅ መለያ ችግር ተከስቷል።",
        );
        stop();
      };
      rec.onend = () => {
        if (fieldRef.current !== fieldId) return;
        flushInterim();
        lastFinalRef.current = "";
        nextIndexRef.current = 0;
        try {
          rec.start();
        } catch {
          stop();
        }
      };

      recRef.current = rec;
      try {
        rec.start();
      } catch {
        toast.error("ማይክሮፎኑን ማስጀመር አልተቻለም።");
        stop();
      }
    },
    [flushInterim, stop],
  );

  return { activeField, interimText, toggleField, stop, cancelInterimAndStop };
}

export function AmharicMicButton({
  isListening,
  onToggle,
}: {
  isListening: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isListening}
      className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
        isListening
          ? "bg-red-500/20 text-red-200 border-red-400/50"
          : "bg-slate-800 hover:bg-slate-700 text-sky-200 border-slate-700"
      }`}
    >
      {isListening ? (
        <>
          <Square className="w-2.5 h-2.5 fill-current" />
          <span>ያቁሙ</span>
        </>
      ) : (
        <>
          <Mic className="w-3 h-3" />
          <span>በድምፅ (አማ)</span>
        </>
      )}
    </button>
  );
}
