export interface ModelChoice {
  id: string;
  label: string;
  tagline: string;
  provider: "anthropic" | "openai-compat";
}

export const ANTHROPIC_MODELS: ModelChoice[] = [
  {
    id: "claude-opus-4-7",
    label: "Claude Opus 4.7",
    tagline: "Best quality · slower",
    provider: "anthropic",
  },
  {
    id: "claude-sonnet-4-6",
    label: "Claude Sonnet 4.6",
    tagline: "Balanced",
    provider: "anthropic",
  },
  {
    id: "claude-haiku-4-5",
    label: "Claude Haiku 4.5",
    tagline: "Fastest · cheapest",
    provider: "anthropic",
  },
];

export const OPENAI_MODELS: ModelChoice[] = [
  { id: "gpt-4o", label: "GPT-4o", tagline: "Balanced", provider: "openai-compat" },
  { id: "gpt-4o-mini", label: "GPT-4o mini", tagline: "Fast", provider: "openai-compat" },
];

export function modelsForProvider(
  provider: "anthropic" | "openai-compat"
): ModelChoice[] {
  return provider === "anthropic" ? ANTHROPIC_MODELS : OPENAI_MODELS;
}
