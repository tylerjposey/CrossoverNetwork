import { useRef, useState } from 'react';
import { Sparkles, ArrowLeft, Mic, Square, Plus, RotateCw } from 'lucide-react';
import { useGetCrossoverOptions, getGetCrossoverOptionsQueryKey, type DeckAnswers } from '@workspace/api-client-react';
import { Pill } from '@/components/crossover/shell';
import { Chips } from '@/components/crossover/chips';
import { useDictation } from '@/hooks/use-dictation';
import { ABOUT_MAX, CAREER_MAX, HOBBY_CHARS, HOBBY_MAX, INDUSTRY_MAX, addOther, canBuild, toggle } from '@/lib/answers';

const input = 'mt-2 w-full rounded-2xl border border-input bg-background/60 px-3.5 py-2.5 text-[15px] placeholder:text-muted-foreground/60 focus:border-[hsl(var(--ring))] focus:outline-none';
const label = 'block text-sm font-semibold leading-snug';

function ChipSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" data-testid="skeleton-options">
      {[0, 1, 2].map((i) => (
        <div key={i}>
          <div className="skel h-4 w-56 rounded-full" />
          <div className="mt-3 flex flex-wrap gap-2">
            {[24, 32, 20, 28, 36, 22].map((w, j) => <div key={j} className="skel h-11 rounded-full" style={{ width: `${w * 4}px` }} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Onboarding({
  answers, setAnswers, remaining, onBuild, building, error, notice, hasDeck, onBackToDeck,
}: {
  answers: DeckAnswers; setAnswers: (a: DeckAnswers) => void; remaining: number; onBuild: () => void; building: boolean;
  error: string | null; notice: string | null; hasDeck: boolean; onBackToDeck: () => void;
}) {
  const optionsQ = useGetCrossoverOptions({ query: { queryKey: getGetCrossoverOptionsQueryKey(), staleTime: Infinity, retry: 1 } });
  const options = optionsQ.data;

  // Every edit merges into the latest answers, so a dictation result and a chip tap
  // landing before the next render never overwrite each other.
  const latest = useRef(answers);
  latest.current = answers;
  const update = (patch: Partial<DeckAnswers>) => {
    latest.current = { ...latest.current, ...patch };
    setAnswers(latest.current);
  };

  const about = answers.about ?? '';
  const dictation = useDictation(about, (v) => update({ about: v.slice(0, ABOUT_MAX) }), ABOUT_MAX);
  const [other, setOther] = useState('');
  const addHobby = () => {
    const next = addOther(latest.current.hobbies, other, HOBBY_MAX, options?.hobbies);
    if (next !== latest.current.hobbies) update({ hobbies: next });
    setOther('');
  };

  const disabled = building || dictation.active || !options || !canBuild(answers) || remaining <= 0;
  const hobbyOptions = options
    ? [...options.hobbies, ...answers.hobbies.filter((h) => !options.hobbies.includes(h))].map((h) => ({ value: h, label: h }))
    : [];

  return (
    <section className="rise pt-6">
      {hasDeck && (
        <button type="button" onClick={onBackToDeck} data-testid="button-back-to-deck" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to your deck
        </button>
      )}
      <div className="flex items-center justify-between gap-2">
        <Pill tone="yours">Start here</Pill>
        <span data-testid="text-quota" className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground">
          AI builds left this hour: {remaining} of 5
        </span>
      </div>
      <h1 className="mt-4 text-[36px] font-extrabold leading-[1.04] tracking-tight">
        Find people headed <span className="grad-text">where you're headed.</span>
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        A few quick taps and we'll find ten students and young professionals worth meeting, including one wildcard.
      </p>
      <p data-testid="text-how-it-works" className="mt-4 rounded-2xl border border-card-border bg-card px-4 py-3 text-sm font-semibold leading-snug">
        Answer a few questions → Swipe right on people → Message them
      </p>

      <form
        className="mt-4 space-y-7 rounded-[24px] border border-card-border bg-card p-4"
        onSubmit={(e) => { e.preventDefault(); if (!disabled) onBuild(); }}
        // Enter in a text field never submits: each build spends one of the hourly
        // AI builds, so only the Build button builds. "Done" just closes the keyboard.
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
          e.preventDefault();
          if (e.target.id !== 'hobby-other') e.target.blur();
        }}
      >
        <p id="about-privacy" className="rounded-2xl border border-border bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground" data-testid="text-privacy-notice">
          Crossover saves your answers, profile edits, and deck choices or connections; your answers and AI results may also appear on public History.
          {' '}When you build a deck, rewrite an icebreaker, or request a simulated reply, relevant text and profile details go to Anthropic's Claude Haiku model.
          {' '}Select Delete my data at the bottom of any page to erase your saved answers, profile, deck, connections, and History entries; anonymous AI-call counts remain for the daily cap, and requests already sent to Anthropic cannot be erased here.
        </p>
        <div>
          <label htmlFor="major" className={label}>1. What's your major?</label>
          <input
            id="major" data-testid="input-major" value={answers.major} maxLength={150} list="major-options" autoComplete="off" enterKeyHint="done"
            onChange={(e) => update({ major: e.target.value })} placeholder="e.g. Management Information Systems" className={input}
          />
          <datalist id="major-options">{options?.majors.map((m) => <option key={m} value={m} />)}</datalist>
        </div>

        {optionsQ.isLoading ? <ChipSkeleton /> : !options ? (
          <div role="alert" className="rounded-2xl bg-[hsl(352_85%_62%/.14)] p-3 text-sm text-[hsl(352_90%_82%)]" data-testid="text-options-error">
            We couldn't load the questions.
            <button type="button" onClick={() => optionsQ.refetch()} disabled={optionsQ.isFetching} data-testid="button-options-retry"
              className="ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-current px-4 py-2 font-semibold disabled:opacity-50">
              <RotateCw className="h-4 w-4" aria-hidden /> Try again
            </button>
          </div>
        ) : (
          <>
            <Chips
              legend="2. Where are you headed? (pick any)" hint="Not sure is a great answer. We'll show you people on lots of paths."
              testId="chips-career" featured="exploring" max={CAREER_MAX} selected={answers.career_paths}
              options={options.career_paths.map((c) => ({ value: c.id, label: c.label, description: c.description }))}
              onToggle={(v) => update({ career_paths: toggle(latest.current.career_paths, v, CAREER_MAX) })}
            />
            <Chips
              legend="3. What problems or industries interest you? (optional)" testId="chips-industry" max={INDUSTRY_MAX}
              selected={answers.industries} options={options.industries.map((i) => ({ value: i.id, label: i.label }))}
              onToggle={(v) => update({ industries: toggle(latest.current.industries, v, INDUSTRY_MAX) })}
            />
            <Chips
              legend="4. Outside of class you're into… (pick 3+)" testId="chips-hobby" max={HOBBY_MAX}
              selected={answers.hobbies} options={hobbyOptions}
              onToggle={(v) => update({ hobbies: toggle(latest.current.hobbies, v, HOBBY_MAX) })}
            >
              <label htmlFor="hobby-other" className="mt-3 block text-xs font-semibold text-muted-foreground">Other</label>
              <div className="mt-1 flex gap-2">
                <input
                  id="hobby-other" data-testid="input-hobby-other" value={other} maxLength={HOBBY_CHARS * 2}
                  disabled={answers.hobbies.length >= HOBBY_MAX} placeholder="Add your own" enterKeyHint="enter"
                  onChange={(e) => setOther(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHobby(); } }}
                  className={`${input} mt-0 min-w-0 flex-1 disabled:opacity-50`}
                />
                <button
                  type="button" onClick={addHobby} data-testid="button-hobby-add" disabled={!other.trim() || answers.hobbies.length >= HOBBY_MAX}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden /> Add
                </button>
              </div>
            </Chips>
          </>
        )}

        <fieldset className="min-w-0 space-y-4">
          <legend className={label}>5. A little more (optional)</legend>
          {/* Name and study year are intentionally not collected (privacy audit). */}
          <div>
            <label htmlFor="school" className="block text-xs font-semibold text-muted-foreground">School</label>
            <input id="school" data-testid="input-school" value={answers.school ?? ''} maxLength={150} enterKeyHint="done"
              onChange={(e) => update({ school: e.target.value })} className={input} />
          </div>
          <div>
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="about" className="block text-xs font-semibold text-muted-foreground">One line about you</label>
              <span id="about-count" data-testid="text-char-count" aria-live="polite" className={`shrink-0 font-mono text-xs ${about.length > 250 ? 'text-[hsl(45_95%_72%)]' : 'text-muted-foreground'}`}>
                {about.length}/{ABOUT_MAX}
              </span>
            </div>
            <input
              id="about" data-testid="input-about" value={about} maxLength={ABOUT_MAX} readOnly={dictation.active} enterKeyHint="done"
              onChange={(e) => update({ about: e.target.value.slice(0, ABOUT_MAX) })}
              placeholder="e.g. I like fixing messy spreadsheets and want to learn how companies use data."
              aria-describedby="about-count about-disclosure about-dictation-status about-privacy" className={input}
            />
            <div className="mt-2">
              <button
                type="button"
                data-testid="button-dictate"
                aria-controls="about"
                aria-pressed={dictation.active}
                disabled={!dictation.supported || building || (!dictation.active && about.length >= ABOUT_MAX)}
                onClick={dictation.active ? dictation.stop : dictation.start}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--ring))] disabled:cursor-not-allowed disabled:opacity-50 ${dictation.active ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground hover:bg-muted'}`}
              >
                {dictation.active ? <Square className="h-4 w-4" aria-hidden /> : <Mic className="h-4 w-4" aria-hidden />}
                {dictation.active ? 'Stop dictation' : 'Dictate'}
              </button>
              <p id="about-dictation-status" role="status" aria-live="polite" className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {dictation.message || (dictation.supported
                  ? 'Speak instead of typing. Allow microphone access when asked. Your browser may process speech online. Dictation does not use AI builds.'
                  : 'Voice dictation is not supported in this browser. You can still type, or use your keyboard’s microphone.')}
              </p>
            </div>
          </div>
        </fieldset>

        <div>
          <p id="about-disclosure" className="text-xs leading-relaxed text-muted-foreground" data-testid="text-disclosure">
            Your submitted answers and results are visible on the public History page. Don't include your name, contact details, or unrelated personal information.
          </p>
          {notice && <p className="mt-3 rounded-2xl bg-[hsl(45_95%_60%/.12)] p-3 text-sm text-[hsl(45_95%_78%)]" data-testid="text-insufficient">{notice}</p>}
          {error && <p role="alert" className="mt-3 rounded-2xl bg-[hsl(352_85%_62%/.14)] p-3 text-sm text-[hsl(352_90%_82%)]" data-testid="text-build-error">{error}</p>}
          <button
            type="submit"
            disabled={disabled}
            data-testid="button-build"
            className="grad-accent mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[15px] font-bold text-[hsl(250_30%_8%)] transition-transform active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden /> {hasDeck ? 'Build a new deck' : 'Build my deck'}
          </button>
          {options && !canBuild(answers) && remaining > 0 && (
            <p className="mt-2 text-center text-xs text-muted-foreground" data-testid="text-build-needs">Add your major, at least one path and one interest to build.</p>
          )}
          {remaining <= 0 && <p className="mt-2 text-center text-xs text-muted-foreground">You have reached the limit for this hour, try again later</p>}
        </div>
      </form>
    </section>
  );
}
