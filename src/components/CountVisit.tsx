"use client";

import { useEffect } from "react";
import { countThisWeek } from "@/lib/count-client";

// Renders nothing. When a student opens a PDF it counts them for the week, a few seconds after
// the page appears so it never competes with the PDF itself for the phone's connection.
export function CountVisit() {
  useEffect(() => {
    const timer = setTimeout(countThisWeek, 3000);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
