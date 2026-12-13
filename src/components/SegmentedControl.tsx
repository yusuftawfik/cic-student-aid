"use client";

// The pill-shaped switch from Figma (SegmentedTab). It is used two ways:
//  - kind "tabs": the tabs on a course page (each one controls a panel below it)
//  - kind "choice": a plain pick-one list, like the Section picker in the add-file sheet
type Option<K extends string> = { key: K; label: string };

type SegmentedControlProps<K extends string> = {
  options: Option<K>[];
  value: K;
  onChange: (key: K) => void;
  kind: "tabs" | "choice";
  label?: string;
  disabled?: boolean;
  className?: string;
};

export function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
  kind,
  label,
  disabled = false,
  className = "",
}: SegmentedControlProps<K>) {
  const tabs = kind === "tabs";

  return (
    <div
      role={tabs ? "tablist" : "radiogroup"}
      aria-label={label}
      className={`flex shrink-0 items-center gap-1 overflow-x-auto rounded-lg border border-line bg-muted p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            role={tabs ? "tab" : "radio"}
            id={tabs ? `tab-${option.key}` : undefined}
            aria-selected={tabs ? selected : undefined}
            aria-checked={tabs ? undefined : selected}
            aria-controls={tabs ? `panel-${option.key}` : undefined}
            disabled={disabled}
            onClick={(event) => {
              onChange(option.key);
              // The track scrolls on small phones, so keep the chosen option in view.
              event.currentTarget.scrollIntoView({ inline: "nearest", block: "nearest" });
            }}
            className={`flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-label transition-colors duration-200 active:scale-95 ${
              selected ? "bg-accent text-fg-on-accent" : "text-fg-secondary hover:text-fg"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
