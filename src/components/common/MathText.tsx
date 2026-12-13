import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { renderLatexSafe, splitTextByHighlight, tokenizeMathAndText } from '../../lib/katexRenderer';

interface MathTextProps {
  text: string;
  /** Optional phrase to highlight/underline (never breaks KaTeX delimiters) */
  highlight?: string | null;
  /** Optional correction tooltip/inline note shown alongside highlighted phrase */
  correction?: string | null;
  className?: string;
}

export const MathText: React.FC<MathTextProps> = React.memo(
  ({ text, highlight, correction, className = '' }) => {
    const tokens = useMemo(() => tokenizeMathAndText(text), [text]);
    const trimmedHighlight = highlight?.trim() || null;

    return (
      <span className={`leading-relaxed break-words ${className}`}>
        {tokens.map((token, idx) => {
          if (token.kind === 'math') {
            const rendered = renderLatexSafe(token.formula, token.displayMode);
            const isWholeMathHighlighted =
              Boolean(trimmedHighlight) &&
              (token.raw.toLowerCase() === trimmedHighlight!.toLowerCase() ||
                token.formula.toLowerCase() === trimmedHighlight!.toLowerCase());

            if (rendered.error || !rendered.html) {
              return (
                <span
                  key={idx}
                  title={`Cú pháp LaTeX chưa hợp lệ: ${rendered.error ?? ''}`}
                  className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 font-mono text-xs text-amber-900 ring-1 ring-amber-300"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>{token.raw}</span>
                </span>
              );
            }

            const mathElement = (
              <span
                key={idx}
                className={token.displayMode ? 'my-2 block overflow-x-auto' : 'inline'}
                dangerouslySetInnerHTML={{ __html: rendered.html }}
              />
            );

            if (isWholeMathHighlighted) {
              return (
                <mark
                  key={idx}
                  title={correction ? `Sửa đúng: ${correction}` : undefined}
                  className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-950 underline decoration-amber-600 decoration-wavy decoration-2 underline-offset-4"
                >
                  {mathElement}
                </mark>
              );
            }

            return mathElement;
          }

          // Plain text segment outside of KaTeX delimiters
          const pieces = splitTextByHighlight(token.raw, trimmedHighlight);
          return (
            <React.Fragment key={idx}>
              {pieces.map((piece, pIdx) =>
                piece.isHighlighted ? (
                  <mark
                    key={pIdx}
                    title={correction ? `Bản chuẩn: ${correction}` : undefined}
                    className="rounded bg-amber-100/90 px-1.5 py-0.5 font-semibold text-amber-950 underline decoration-amber-600 decoration-2 underline-offset-4"
                  >
                    {piece.text}
                  </mark>
                ) : (
                  <span key={pIdx} className="whitespace-pre-line">
                    {piece.text}
                  </span>
                )
              )}
            </React.Fragment>
          );
        })}
      </span>
    );
  }
);

MathText.displayName = 'MathText';
