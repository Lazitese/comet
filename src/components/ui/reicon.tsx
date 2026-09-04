"use client";

import React from "react";
import type { IconWeight } from "reicon-react";
import * as ReiconIcons from "reicon-react";

export interface ReiconProps extends React.SVGProps<SVGSVGElement> {
  name: string;
  size?: number | string;
  color?: string;
  weight?: IconWeight | "outline" | "filled";
  className?: string;
}

/**
 * First-class Reicon component adapter (https://reicon.dev/)
 * Supports 2,670+ handcrafted icons in both Outline and Filled weights.
 */
export function Reicon({
  name,
  size = 20,
  color = "currentColor",
  weight = "Outline",
  className = "",
  ...props
}: ReiconProps) {
  const normalizedWeight: IconWeight =
    weight?.toLowerCase() === "filled" ? "Filled" : "Outline";
  // Try to find the named icon in reicon-react exports
  const IconComp = (ReiconIcons as Record<string, any>)[name];

  if (!IconComp) {
    // Fallback to Activity if icon name not found
    const Fallback = ReiconIcons.Activity;
    return Fallback ? (
      <Fallback
        size={size}
        color={color}
        weight={normalizedWeight}
        className={className}
        {...props}
      />
    ) : null;
  }

  return (
    <IconComp
      size={size}
      color={color}
      weight={normalizedWeight}
      className={className}
      {...props}
    />
  );
}

export { ReiconIcons };
