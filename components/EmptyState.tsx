import { Icon } from "./Icon";

export function EmptyState({
  icon = "Inbox",
  title,
  message,
  action,
}: {
  icon?: string;
  title: string;
  message?: string;
  action?: { label: string; onClick?: () => void; href?: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <Icon name={icon} className="h-10 w-10 text-[color:var(--color-muted-fg)]" aria-hidden />
      <h3 className="font-mono text-lg font-600 text-foreground">{title}</h3>
      {message && <p className="max-w-md text-sm text-[color:var(--color-muted-fg)]">{message}</p>}
      {action && (
        action.href ? (
          <a
            href={action.href}
            className="mt-1 rounded-md bg-accent px-4 py-2 text-sm font-500 text-[color:var(--color-primary)] transition-transform duration-150 ease-out hover:opacity-90 active:scale-[0.98] cursor-pointer"
          >
            {action.label}
          </a>
        ) : (
          <button
            onClick={action.onClick}
            className="mt-1 rounded-md bg-accent px-4 py-2 text-sm font-500 text-[color:var(--color-primary)] transition-transform duration-150 ease-out hover:opacity-90 active:scale-[0.98] cursor-pointer"
          >
            {action.label}
          </button>
        )
      )}
    </div>
  );
}
