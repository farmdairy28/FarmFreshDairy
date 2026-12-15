import React from 'react';

/**
 * Splits a headline into words that rise out of their own masks one after another.
 * - Inside an element with `words-in`: plays on page load (hero / page titles).
 * - Inside a `[data-reveal]` block: plays when the block scrolls into view (section headings).
 * The text stays real text with normal spaces, so SEO and screen readers read it as usual.
 * `start` offsets the word index, to continue a stagger across several SplitWords.
 */
export function SplitWords({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, i) => (
        <React.Fragment key={`${word}-${i}`}>
          <span className="word">
            <span style={{ '--wi': start + i } as React.CSSProperties}>{word}</span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </>
  );
}
