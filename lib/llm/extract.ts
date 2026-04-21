const DECK_OPEN = /<deck-stage[^>]*>/i;
const DECK_CLOSE = /<\/deck-stage>/i;

export interface SplitOutput {
  /** Prose the model wrote before opening <deck-stage>. */
  preamble: string;
  /** Deck HTML between the open and close tags. null if not yet closed. */
  deck: string | null;
  /** True if <deck-stage> has opened (even if not yet closed). */
  deckStarted: boolean;
}

export function splitDeckFromResponse(text: string): SplitOutput {
  const open = text.match(DECK_OPEN);
  if (!open || open.index === undefined) {
    return { preamble: text.trim(), deck: null, deckStarted: false };
  }
  const preamble = text.slice(0, open.index).trim();
  const afterOpen = text.slice(open.index + open[0].length);
  const close = afterOpen.match(DECK_CLOSE);
  if (!close || close.index === undefined) {
    // Deck is opening but hasn't closed yet — still streaming.
    return { preamble, deck: null, deckStarted: true };
  }
  const deck = afterOpen.slice(0, close.index).trim();
  return { preamble, deck, deckStarted: true };
}

export function countSlides(deckHtml: string): number {
  const matches = deckHtml.match(/<section[^>]*class="[^"]*\bslide\b[^"]*"/gi);
  return matches ? matches.length : 0;
}

export function fallbackDeck(text: string): string | null {
  // If Claude forgot the <deck-stage> wrapper, salvage the deck by
  // grabbing everything from the first <section class="slide"> onwards.
  // Trailing ```, </p>, or similar trailing wrappers are stripped.
  const firstMatch = text.match(/<section[^>]*class="[^"]*\bslide\b[^"]*"/i);
  if (!firstMatch || firstMatch.index === undefined) return null;
  let slice = text.slice(firstMatch.index);
  // Strip trailing markdown fences if present.
  slice = slice.replace(/```\s*$/, "").trim();
  return slice;
}
