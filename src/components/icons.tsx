// Icon paths exported from the Figma file. Colour comes from the text colour.
type IconProps = { className?: string };

function Icon({ d, className = "" }: { d: string[]; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-6 shrink-0 ${className}`}
    >
      {d.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

export const ChevronRight = ({ className = "" }: IconProps) => (
  <Icon d={["M9 18L15 12L9 6"]} className={`rtl:-scale-x-100 ${className}`} />
);

export const ChevronLeft = ({ className = "" }: IconProps) => (
  <Icon d={["M15 18L9 12L15 6"]} className={`rtl:-scale-x-100 ${className}`} />
);

export const Plus = ({ className }: IconProps) => <Icon d={["M5 12H19", "M12 5V19"]} className={className} />;

export const Close = ({ className }: IconProps) => <Icon d={["M18 6L6 18", "M6 6L18 18"]} className={className} />;

export const Trash = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={["M3 6H21", "M19 6V20C19 21 18 22 17 22H7C6 22 5 21 5 20V6", "M8 6V4C8 3 9 2 10 2H14C15 2 16 3 16 4V6", "M10 11V17", "M14 11V17"]}
  />
);

export const Upload = ({ className }: IconProps) => (
  <Icon d={["M21 15V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V15", "M17 8L12 3L7 8", "M12 3V15"]} className={className} />
);

export const Menu = ({ className }: IconProps) => (
  <Icon d={["M4 12H20", "M4 6H20", "M4 18H20"]} className={className} />
);

// A pencil: the owner's "edit this file" button.
export const Edit = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={[
      "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
      "m15 5 4 4",
    ]}
  />
);

// Two diagonal arrows pointing outwards / inwards: enter and leave full screen.
export const Maximize = ({ className }: IconProps) => (
  <Icon d={["M15 3H21V9", "M21 3L14 10", "M3 21L10 14", "M9 21H3V15"]} className={className} />
);

export const Minimize = ({ className }: IconProps) => (
  <Icon d={["M14 10L21 3", "M20 10H14V4", "M3 21L10 14", "M4 14H10V20"]} className={className} />
);

// Three sliders: the owner's "edit sections" button.
export const Settings = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={["M21 4H14", "M10 4H3", "M21 12H12", "M8 12H3", "M21 20H16", "M12 20H3", "M14 2V6", "M8 10V14", "M16 18V22"]}
  />
);

export const CircleAlert = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={[
      "M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z",
      "M12 8V12",
      "M12 16H12.01",
    ]}
  />
);

export const Download = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={["M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15", "M7 10L12 15L17 10", "M12 15V3"]}
  />
);

export const FileNotes = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={[
      "M12 7V21",
      "M3 18C2.73478 18 2.48043 17.8946 2.29289 17.7071C2.10536 17.5196 2 17.2652 2 17V4C2 3.73478 2.10536 3.48043 2.29289 3.29289C2.48043 3.10536 2.73478 3 3 3H8C9.06087 3 10.0783 3.42143 10.8284 4.17157C11.5786 4.92172 12 5.93913 12 7C12 5.93913 12.4214 4.92172 13.1716 4.17157C13.9217 3.42143 14.9391 3 16 3H21C21.2652 3 21.5196 3.10536 21.7071 3.29289C21.8946 3.48043 22 3.73478 22 4V17C22 17.2652 21.8946 17.5196 21.7071 17.7071C21.5196 17.8946 21.2652 18 21 18H15C14.2044 18 13.4413 18.3161 12.8787 18.8787C12.3161 19.4413 12 20.2044 12 21C12 20.2044 11.6839 19.4413 11.1213 18.8787C10.5587 18.3161 9.79565 18 9 18H3Z",
    ]}
  />
);

// A printer: print the quiz or save it as a PDF.
export const Printer = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={[
      "M6 9V2H18V9",
      "M6 18H4A2 2 0 0 1 2 16V11A2 2 0 0 1 4 9H20A2 2 0 0 1 22 11V16A2 2 0 0 1 20 18H18",
      "M6 14H18V22H6Z",
    ]}
  />
);

// A clipboard with a checklist: mock exams.
export const ClipboardList = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={[
      "M9 2H15A1 1 0 0 1 16 3V5A1 1 0 0 1 15 6H9A1 1 0 0 1 8 5V3A1 1 0 0 1 9 2Z",
      "M16 4H18A2 2 0 0 1 20 6V20A2 2 0 0 1 18 22H6A2 2 0 0 1 4 20V6A2 2 0 0 1 6 4H8",
      "M12 11H16",
      "M12 16H16",
      "M8 11H8.01",
      "M8 16H8.01",
    ]}
  />
);

export const FilePdf = ({ className }: IconProps) => (
  <Icon
    className={className}
    d={[
      "M15 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V7L15 2Z",
      "M14 2V6C14 6.53043 14.2107 7.03914 14.5858 7.41421C14.9609 7.78929 15.4696 8 16 8H20",
      "M10 9H8",
      "M16 13H8",
      "M16 17H8",
    ]}
  />
);
