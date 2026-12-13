import katex from 'katex';

export type ContentToken =
  | { kind: 'text'; raw: string }
  | { kind: 'math'; raw: string; formula: string; displayMode: boolean };

export interface RenderedMathResult {
  html: string | null;
  error: string | null;
}

const katexCache = new Map<string, RenderedMathResult>();

export function renderLatexSafe(formula: string, displayMode: boolean): RenderedMathResult {
  const cacheKey = `${displayMode ? 'D' : 'I'}:${formula}`;
  const cached = katexCache.get(cacheKey);
  if (cached) return cached;

  try {
    const html = katex.renderToString(formula, {
      displayMode,
      throwOnError: true,
      strict: false,
      trust: false,
    });
    const res: RenderedMathResult = { html, error: null };
    if (katexCache.size > 1000) katexCache.clear();
    katexCache.set(cacheKey, res);
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi cú pháp LaTeX';
    const res: RenderedMathResult = { html: null, error: msg };
    katexCache.set(cacheKey, res);
    return res;
  }
}

/**
 * Tokenizes mixed Vietnamese prose and LaTeX delimiters (`$$...$$`, `\[...\]`, `$...$`, `\(...\)`)
 * without ever splitting inside a math delimiter. Unclosed single `$` falls back safely to a math token
 * with `throwOnError` or plain text warning.
 */
export function tokenizeMathAndText(input: string): ContentToken[] {
  if (!input) return [];

  const tokens: ContentToken[] = [];
  let cursor = 0;
  const len = input.length;

  const pushText = (str: string) => {
    if (!str) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === 'text') {
      prev.raw += str;
    } else {
      tokens.push({ kind: 'text', raw: str });
    }
  };

  while (cursor < len) {
    // Escaped dollar `\$`
    if (input[cursor] === '\\' && cursor + 1 < len && input[cursor + 1] === '$') {
      pushText('$');
      cursor += 2;
      continue;
    }

    // Display math `$$...$$`
    if (input.startsWith('$$', cursor)) {
      const closeIdx = input.indexOf('$$', cursor + 2);
      if (closeIdx !== -1) {
        const raw = input.slice(cursor, closeIdx + 2);
        const formula = input.slice(cursor + 2, closeIdx).trim();
        tokens.push({ kind: 'math', raw, formula, displayMode: true });
        cursor = closeIdx + 2;
        continue;
      }
    }

    // Display math `\[...\]`
    if (input.startsWith('\\[', cursor)) {
      const closeIdx = input.indexOf('\\]', cursor + 2);
      if (closeIdx !== -1) {
        const raw = input.slice(cursor, closeIdx + 2);
        const formula = input.slice(cursor + 2, closeIdx).trim();
        tokens.push({ kind: 'math', raw, formula, displayMode: true });
        cursor = closeIdx + 2;
        continue;
      }
    }

    // Inline math `\(...\)`
    if (input.startsWith('\\(', cursor)) {
      const closeIdx = input.indexOf('\\)', cursor + 2);
      if (closeIdx !== -1) {
        const raw = input.slice(cursor, closeIdx + 2);
        const formula = input.slice(cursor + 2, closeIdx).trim();
        tokens.push({ kind: 'math', raw, formula, displayMode: false });
        cursor = closeIdx + 2;
        continue;
      }
    }

    // Inline math `$...$`
    if (input[cursor] === '$') {
      let search = cursor + 1;
      let closeIdx = -1;
      while (search < len) {
        if (input[search] === '\\' && search + 1 < len) {
          search += 2;
          continue;
        }
        if (input[search] === '$') {
          closeIdx = search;
          break;
        }
        search += 1;
      }

      if (closeIdx !== -1 && closeIdx > cursor + 1) {
        const raw = input.slice(cursor, closeIdx + 1);
        const formula = input.slice(cursor + 1, closeIdx);
        tokens.push({ kind: 'math', raw, formula, displayMode: false });
        cursor = closeIdx + 1;
        continue;
      } else if (closeIdx === -1) {
        // Unclosed `$` -> treat remainder until newline as broken math so user sees gentle fallback warning
        const newlineIdx = input.indexOf('\n', cursor + 1);
        const end = newlineIdx === -1 ? len : newlineIdx;
        const raw = input.slice(cursor, end);
        const formula = input.slice(cursor + 1, end);
        tokens.push({ kind: 'math', raw, formula: formula + ' \\invalid_unclosed_delimiter', displayMode: false });
        cursor = end;
        continue;
      }
    }

    pushText(input[cursor]);
    cursor += 1;
  }

  return tokens;
}

export interface TextHighlightPiece {
  text: string;
  isHighlighted: boolean;
}

/**
 * Splits a plain text segment (OUTSIDE of KaTeX math blocks) by `highlight` phrase
 * case-insensitively so math formulas are never corrupted.
 */
export function splitTextByHighlight(text: string, highlight?: string | null): TextHighlightPiece[] {
  const needle = highlight?.trim();
  if (!needle) {
    return [{ text, isHighlighted: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const pieces: TextHighlightPiece[] = [];
  let start = 0;

  while (start < text.length) {
    const idx = lowerText.indexOf(lowerNeedle, start);
    if (idx === -1) {
      pieces.push({ text: text.slice(start), isHighlighted: false });
      break;
    }
    if (idx > start) {
      pieces.push({ text: text.slice(start, idx), isHighlighted: false });
    }
    pieces.push({ text: text.slice(idx, idx + needle.length), isHighlighted: true });
    start = idx + needle.length;
  }

  return pieces.length > 0 ? pieces : [{ text, isHighlighted: false }];
}
