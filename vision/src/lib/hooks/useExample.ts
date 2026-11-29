"use client";

import { useSearchParams } from "next/navigation";

/** `?ejemplo=1` muestra la pantalla con datos de ejemplo (nunca se guardan). */
export function useExampleMode(): boolean {
  return useSearchParams().get("ejemplo") === "1";
}
