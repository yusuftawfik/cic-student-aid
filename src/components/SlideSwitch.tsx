"use client";

import { useEffect, useState, type ReactNode } from "react";

const DURATION_MS = 500; // matches --animate-slide-in / --animate-slide-out in globals.css

// Shows one panel at a time and slides between them when the active one changes.
// The new panel comes in from the side of the tab that was picked, while the old one leaves the
// other way (flipped automatically for right-to-left languages). The old panel is only kept for
// the length of the slide, and it can't be tapped, focused or read out while it leaves.
export function SlideSwitch({
  activeKey,
  order,
  render,
  panelClassName = "",
}: {
  activeKey: string;
  // Every key, in the order the tabs appear. Decides which way the slide goes.
  order: string[];
  render: (key: string) => ReactNode;
  panelClassName?: string;
}) {
  const [previous, setPrevious] = useState(activeKey);
  const [motion, setMotion] = useState<{ leaving: string; forward: boolean } | null>(null);

  // The active panel just changed. Work out which way to slide (this is React's "adjust state
  // while rendering" pattern, so there is no extra frame with the wrong panel showing).
  if (activeKey !== previous) {
    const from = order.indexOf(previous);
    const to = order.indexOf(activeKey);
    setPrevious(activeKey);
    // A panel that no longer exists (a deleted section) has nothing to slide out.
    setMotion(from === -1 || to === -1 ? null : { leaving: previous, forward: to > from });
  }

  useEffect(() => {
    if (!motion) return;
    const timer = setTimeout(() => setMotion(null), DURATION_MS + 20);
    return () => clearTimeout(timer);
  }, [motion]);

  // Written out in full so Tailwind can see every class.
  const side = motion?.forward
    ? "[--slide:1] rtl:[--slide:-1]"
    : "[--slide:-1] rtl:[--slide:1]";

  // Same keys in the same list, so the panel that leaves is the very one that was showing
  // (React keeps it as it is instead of building it again).
  const keys = motion ? [motion.leaving, activeKey] : [activeKey];

  return (
    <div className="relative overflow-x-clip">
      {keys.map((key) => {
        const leaving = motion !== null && key === motion.leaving;
        return (
          <div
            key={key}
            role={leaving ? undefined : "tabpanel"}
            id={leaving ? undefined : `panel-${key}`}
            aria-labelledby={leaving ? undefined : `tab-${key}`}
            aria-hidden={leaving || undefined}
            inert={leaving}
            className={`${panelClassName} ${
              leaving
                ? `pointer-events-none absolute inset-x-0 top-0 animate-slide-out ${side}`
                : motion
                  ? `animate-slide-in ${side}`
                  : ""
            }`}
          >
            {render(key)}
          </div>
        );
      })}
    </div>
  );
}
