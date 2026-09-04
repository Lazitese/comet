"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

type Language = "EN" | "AM";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Simple dictionary for now
const dictionary: Record<string, Record<Language, string>> = {
  // Navigation
  "nav.overview": { EN: "Overview", AM: "አጠቃላይ እይታ" },
  "nav.groups": { EN: "Groups", AM: "ቡድኖች" },
  "nav.members": { EN: "Members", AM: "አባላት" },
  "nav.meetings": { EN: "Meetings", AM: "ስብሰባዎች" },
  "nav.schedules": { EN: "Schedules", AM: "መርሐ ግብር" },
  "nav.analytics": { EN: "Analytics", AM: "ትንታኔ" },
  "nav.audit": { EN: "Audit Log", AM: "የኦዲት መዝገብ" },
  
  // Sections
  "section.operations": { EN: "OPERATIONS", AM: "ክዋኔዎች" },
  "section.meetings": { EN: "MEETINGS", AM: "ስብሰባዎች" },
  "section.insights": { EN: "INSIGHTS", AM: "ግንዛቤዎች" },
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("EN");

  useEffect(() => {
    const saved = localStorage.getItem("govsync-lang") as Language;
    if (saved === "EN" || saved === "AM") {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("govsync-lang", lang);
  };

  const t = (key: string): string => {
    if (dictionary[key]) {
      return dictionary[key][language];
    }
    // Fallback to English key name if not found
    return key.split('.').pop() || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
