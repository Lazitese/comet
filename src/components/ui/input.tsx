import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "w-full h-9 px-3 rounded-lg bg-gs-elevated border border-gs-border text-sm text-gs-text-primary placeholder:text-gs-text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gs-blue/30 focus-visible:border-gs-blue/50 transition-all duration-150",
        className,
      )}
      {...props}
    />
  );
}
