export type RichPart = { text: string; href?: string; code?: boolean; strong?: boolean };

const rich = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;

function pushInline(parts: RichPart[], value: string, extra: Pick<RichPart, 'strong'> = {}) {
  const code = /`([^`]+)`/g;
  let last = 0;
  for (const match of value.matchAll(code)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ ...extra, text: value.slice(last, index) });
    parts.push({ ...extra, code: true, text: match[1] });
    last = index + match[0].length;
  }
  if (last < value.length) parts.push({ ...extra, text: value.slice(last) });
}

export function richParts(value: string): RichPart[] {
  const parts: RichPart[] = [];
  let last = 0;
  for (const match of value.matchAll(rich)) {
    const index = match.index ?? 0;
    if (index > last) pushInline(parts, value.slice(last, index));
    if (match[1]) parts.push({ href: match[2], text: match[1] });
    else if (match[3]) pushInline(parts, match[3], { strong: true });
    else parts.push({ code: true, text: match[4] });
    last = index + match[0].length;
  }
  if (last < value.length) pushInline(parts, value.slice(last));
  return parts.filter((part) => part.text);
}

export function plainText(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .trim();
}
