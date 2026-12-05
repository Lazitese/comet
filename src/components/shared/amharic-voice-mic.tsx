"use client";

import {
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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

  const resolveVoiceValue = useCallback(
    (fieldId: string, committed: string) =>
      activeField === fieldId && interimText
        ? appendAmharicTranscript(committed, interimText)
        : committed,
    [activeField, interimText],
  );

  const voiceLabelProps = useCallback(
    (
      fieldId: string,
      setter: Dispatch<SetStateAction<string>>,
      disabled = false,
    ) => ({
      isListening: activeField === fieldId,
      interimText: activeField === fieldId ? interimText : undefined,
      disabled,
      onToggle: () =>
        toggleField(fieldId, (chunk) =>
          setter((prev) => appendAmharicTranscript(prev, chunk)),
        ),
    }),
    [activeField, interimText, toggleField],
  );

  const voiceFieldProps = useCallback(
    (
      fieldId: string,
      committedValue: string,
      setter: Dispatch<SetStateAction<string>>,
      baseClassName: string,
    ) => {
      const isListening = activeField === fieldId;
      return {
        value: resolveVoiceValue(fieldId, committedValue),
        onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
          if (isListening) {
            cancelInterimAndStop();
          }
          setter(e.target.value);
        },
        className: `${baseClassName} ${
          isListening ? "border-[#0077BE] ring-2 ring-[#0077BE]/15" : ""
        }`.trim(),
      };
    },
    [activeField, cancelInterimAndStop, resolveVoiceValue],
  );

  return {
    activeField,
    interimText,
    toggleField,
    stop,
    cancelInterimAndStop,
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
  };
}

export function VoiceFieldLabel({
  label,
  isListening,
  onToggle,
  disabled = false,
  interimText,
  labelClassName = "text-xs font-medium text-slate-700",
}: {
  label: string;
  isListening: boolean;
  onToggle: () => void;
  disabled?: boolean;
  interimText?: string;
  labelClassName?: string;
}) {
  return (
    <div className="mb-1 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className={labelClassName}>{label}</label>
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-pressed={isListening}
          aria-label={
            isListening
              ? `${label} የድምፅ መቅጃ አቁም`
              : `${label} በአማርኛ በድምፅ ጻፍ`
          }
          title="በአማርኛ ድምፅ ወደ ጽሑፍ (am-ET)"
          className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-medium border transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
            isListening
              ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
              : "bg-slate-100 hover:bg-[#E8F4FC] text-[#005894] border-slate-200/90"
          }`}
        >
          {isListening ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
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
      </div>

      {isListening && (
        <div className="text-[11px] text-[#005894] bg-[#E8F4FC]/70 border border-[#0077BE]/20 rounded-md px-2 py-0.5 flex items-center gap-1.5">
          <Mic className="w-3 h-3 shrink-0 text-red-600" />
          <span className="truncate">
            {interimText
              ? `በመጻፍ ላይ: ${interimText}`
              : "በአማርኛ ይናገሩ... (am-ET)"}
          </span>
        </div>
      )}
    </div>
  );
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
