"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SlideSwitch } from "@/components/SlideSwitch";

type Tab = { key: string; label: string; panel: ReactNode };

// Only the tab switching runs in the browser. Every panel is built on the server
// and passed in, so the page stays static and no data is fetched here.
export function CourseTabs({ tabs }: { tabs: Tab[] }) {
  const [picked, setPicked] = useState<string>(tabs[0].key);
  // If the owner removed the tab that was open, fall back to the first one.
  const active = tabs.some((tab) => tab.key === picked) ? picked : tabs[0].key;

  return (
    <>
      <SegmentedControl
        kind="tabs"
        options={tabs.map(({ key, label }) => ({ key, label }))}
        value={active}
        onChange={setPicked}
        className="w-fit max-w-full self-center lg:self-start"
      />
      <SlideSwitch
        activeKey={active}
        order={tabs.map((tab) => tab.key)}
        render={(key) => tabs.find((tab) => tab.key === key)?.panel ?? null}
        panelClassName="flex flex-col gap-4"
      />
    </>
  );
}
