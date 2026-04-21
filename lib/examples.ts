export interface Example {
  id: string;
  title: string;
  prompt: string;
  description: string;
}

export const EXAMPLES: Example[] = [
  {
    id: "board-material-deck",
    title: "Board material deck",
    prompt:
      "Create a board material slide deck for a 3-year DX strategy. 10 slides: title, agenda, situation, opportunity, priority matrix, 3-year roadmap, financial impact, risks / governance, KPIs, asks. Corporate navy + orange accent, confidential watermark.",
    description:
      "Confidential board deck layout with navy + orange accent and structured KPI tables.",
  },
  {
    id: "text-particle-effects",
    title: "Text particle effects",
    prompt:
      "Create a very large editable text slide pre-filled with sample fantasy text. For certain words like Fire, Smoke, Metal, Wind, Snow — render visual particle effects that match the word (warm glow for Fire, dimmed gray for Smoke, sharp metallic shadow for Metal, pale motion blur for Wind, cool faint halo for Snow). Dark slate background.",
    description:
      "Ornate typographic deck that visualizes key words with shadow and glow effects.",
  },
  {
    id: "organic-loaders",
    title: "Organic loaders",
    prompt:
      "Prototype 20 simple, tasteful indeterminate loading indicators that fit in a 200×200 space, arranged on a wrapping grid. All black and white, no text. All should have an organic, blobby feeling.",
    description:
      "Catalog slide of 20 organic loader shapes on a clean white grid.",
  },
  {
    id: "app-onboarding",
    title: "App onboarding",
    prompt:
      "Design an onboarding flow for a city bikeshare app. 5 screens: welcome, map, bike details, payment, ride complete. Light background, blue primary color, orange accent. Render each screen as a phone-shaped card.",
    description:
      "Mobile app onboarding deck rendered as phone-shaped screens on a soft background.",
  },
];
