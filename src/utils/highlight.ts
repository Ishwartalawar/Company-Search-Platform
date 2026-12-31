/**
 * Safe text-segment splitter for highlighting matched words or CIN substrings in React.
 * Avoids dangerouslySetInnerHTML completely so untrusted input can never cause XSS.
 */

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export function splitHighlightSegments(text: string, terms: string[]): HighlightSegment[] {
  if (!text) return [{ text: '', highlighted: false }];
  if (!terms.length) return [{ text, highlighted: false }];

  const expanded = new Set<string>();
  for (const t of terms) {
    const clean = t.trim().toLowerCase();
    if (clean.length < 2) continue;
    expanded.add(clean);
    // Allow abbreviation highlights to match legal suffix expansions
    if (clean === 'private') expanded.add('pvt');
    if (clean === 'limited') expanded.add('ltd');
  }

  if (expanded.size === 0) return [{ text, highlighted: false }];

  const pattern = [...expanded]
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

  const regex = new RegExp(`(${pattern})`, 'gi');
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), highlighted: false });
    }
    segments.push({ text: match[0], highlighted: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlighted: false });
  }

  return segments.length ? segments : [{ text, highlighted: false }];
}
