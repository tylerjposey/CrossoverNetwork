import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

export type ChipOption<T extends string = string> = { value: T; label: string; description?: string };

/**
 * A wrapping group of toggle chips. `featured` pulls one option out as a full-width
 * card above the rest so it is easy to find (used for "Not sure yet, exploring").
 */
export function Chips<T extends string>({
  legend, hint, options, selected, onToggle, max, featured, testId, children,
}: {
  legend: string; hint?: string; options: ChipOption<T>[]; selected: T[]; onToggle: (value: T) => void; max: number;
  featured?: T; testId?: string; children?: ReactNode;
}) {
  const full = selected.length >= max;
  const lead = featured ? options.find((o) => o.value === featured) : undefined;
  const rest = lead ? options.filter((o) => o.value !== featured) : options;
  const chip = (o: ChipOption<T>, big = false) => {
    const on = selected.includes(o.value);
    return (
      <button
        key={o.value}
        type="button"
        aria-pressed={on}
        disabled={!on && full}
        onClick={() => onToggle(o.value)}
        data-testid={testId ? `${testId}-${o.value}` : undefined}
        className={`${big ? 'flex w-full flex-col items-start rounded-2xl px-4 py-3 text-left' : 'inline-flex max-w-full items-center rounded-full px-4 py-2 text-left'} min-h-11 gap-1.5 border text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--ring))] disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'}`}
      >
        <span className="inline-flex items-center gap-1.5 break-words">
          {on && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
          {o.label}
        </span>
        {big && o.description && <span className="text-xs font-normal leading-snug text-muted-foreground">{o.description}</span>}
      </button>
    );
  };
  return (
    <fieldset className="min-w-0" data-testid={testId}>
      <legend className="text-sm font-semibold leading-snug">{legend}</legend>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {lead && <div className="mt-3">{chip(lead, true)}</div>}
      <div className="mt-3 flex flex-wrap gap-2">{rest.map((o) => chip(o))}</div>
      {children}
      <p className={`text-xs text-muted-foreground ${full ? 'mt-2' : ''}`} aria-live="polite">{full ? `You picked the max of ${max}. Unselect one to pick another.` : ''}</p>
    </fieldset>
  );
}
