---
name: Crossover delivery constraints
description: Confirmed platform and phased delivery expectations, plus anonymous-history privacy.
---

Crossover launches as a mobile-friendly website, not a native Expo app.
**Why:** The user explicitly selected the website after the attachment and initial mobile selection conflicted.
**How to apply:** Build for public browser testing and mobile widths unless the user changes the platform.

Frame Crossover broadly around connecting students and young professionals to advance their careers, not primarily around meeting people in different majors.
**Why:** The user explicitly requested this positioning after reviewing Phase 1.
**How to apply:** Keep cross-discipline matching as a feature, but use the broader career-connection framing in headlines and product messaging.

Stop after each of the five requested build phases, explain what was built and exactly how to test it, and wait for continuation.
**Why:** The user's product brief explicitly requires phase-by-phase stops.
**How to apply:** Approval of the overall build plan is not permission to skip these review stops.

Public history must show ALL sample and real records across sessions, newest first, with a Your run badge for current-session records.
**Why:** The user says graders may inspect history from a different browser session and the assignment requires every use to be shown.
**How to apply:** Redact emails, phone numbers and URLs to "[removed]" server-side before returning input or AI output for public display. Keep originals server-side only; never expose session identifiers. The later privacy audit supersedes the original disclosure copy and placement: explain collection, Anthropic recipients, public History, and deletion before the first input.

Keep matching inputs focused on school, field, career goals, and interests rather than full resumes, names, or study year.
**Why:** The user's approved privacy audit calls for collecting only necessary matching information and no longer inviting full resume or LinkedIn text.
**How to apply:** Do not reintroduce name/year collection or resume-pasting invitations as part of unrelated UI work. Preserve the browser dictation option.

Provide self-service deletion for the current anonymous browser, without deleting another visitor's or fictional sample data.
**Why:** The user chose a Delete my data button when asked how the privacy disclosure should describe deletion.
**How to apply:** Preserve confirmation, removal from public History, and an honest boundary that the app cannot erase data already sent to Anthropic. Retain only unlinked AI-call counts needed to preserve the global daily cap.

The user says the Anthropic account spending limit is set to $5.
**Why:** The approved audit explicitly says no change is needed to API-key storage or spending settings.
**How to apply:** Leave these settings alone unless requested; this is user-provided information, not an independently verified billing setting.

Limit AI usage globally to 200 logical calls per UTC day, configurable through one constant, as well as five per visitor per rolling hour.
**Why:** The user explicitly added a database-backed global daily cap.
**How to apply:** Count deck builds and rewrites, including errors and model-declared insufficient input; count a build's parse retry only once. Pre-AI input-check rejection is free. A global block logs rate_limited and uses the friendly AI-break message, never the visitor-limit message. Phase 2 must demonstrate all specified input/injection/quota paths, restore the temporarily lowered test cap, and explain how to change the constant.

Keep deck generation concise and non-thinking within the user's 3,500-token budget.
**Why:** Live Haiku responses used the repair retry on renamed wildcard fields and could then truncate, exhausting the sole allowed retry. More explicit brevity/field instructions and non-thinking mode produced a valid live injection-resistant deck.
**How to apply:** Do not silently raise the approved token budget or add retries to compensate for verbose reasoning/output; preserve the single-retry and total-time constraints.
