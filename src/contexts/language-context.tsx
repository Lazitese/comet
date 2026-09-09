"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

import { dictionary, Language } from "@/lib/i18n/dictionary";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("AM");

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

  const t = (key: string, params?: Record<string, string | number>): string => {
    let str = key;
    if (dictionary[key]) {
      str = dictionary[key][language];
    } else {
      // Fallback to English key name if not found
      str = key.split('.').pop() || key;
    }
    
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        str = str.replace(`{${k}}`, String(v));
      });
    }
    return str;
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
