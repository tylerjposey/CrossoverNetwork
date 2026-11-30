// Change this ONE value to change the global allowance; restart/republish afterward.
export const GLOBAL_DAILY_AI_CAP = 200;
export const VISITOR_HOURLY_AI_CAP = 5;
export const ANTHROPIC_MODEL = "claude-haiku-5-5";
export const DECK_MAX_TOKENS = 3500;
export const REWRITE_MAX_TOKENS = 500;
export const REPLY_MAX_TOKENS = 300;
export const REPLY_MAX_CHARS = 280;
export const DECK_DEADLINE_MS = 50_000;
export const ATTEMPT_TIMEOUT_MS = 30_000;
export const AI_BREAK_MESSAGE = "Our AI matchmaker is taking a break. Your info is saved, so try again in a few minutes.";
export const VISITOR_LIMIT_MESSAGE = "You have reached the limit for this hour, try again later";
export const INPUT_MESSAGE = "We need a little more to find your people. Add your major or field, what you want to do next, and one or two things you're into.";
export const ROSTER_EXHAUSTED_MESSAGE = "You've met everyone in the sample roster for now. Check your Connections, or try again later.";
