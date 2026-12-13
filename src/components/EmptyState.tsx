import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
};

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div className="animate-enter flex flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="flex size-18 items-center justify-center rounded-full bg-accent-subtle">
        {icon}
      </span>
      <h2 className="text-title">{title}</h2>
      <p className="text-body text-fg-secondary">{message}</p>
      {action}
    </div>
  );
}
