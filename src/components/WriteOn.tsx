import React from 'react';

type WriteOnProps = {
  text: string;
  /** Seconds before the first letter appears. */
  delay?: number;
  /** Seconds between letters. */
  step?: number;
  className?: string;
  as?: 'span' | 'h1' | 'p';
};

/* Text that writes itself on, one letter after another (each letter fades and rises in).
   Words stay together when the line wraps; Japanese text (no spaces) can wrap anywhere.
   Screen readers get the whole text at once. */
const WriteOn: React.FC<WriteOnProps> = ({ text, delay = 0, step = 0.035, className, as: Tag = 'span' }) => {
  const hasSpaces = /\s/.test(text);
  const words = hasSpaces ? text.split(/(\s+)/) : Array.from(text);
  let index = 0;

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, w) => {
        if (/^\s+$/.test(word)) {
          index += 1;
          return <span key={w} aria-hidden="true"> </span>;
        }
        return (
          <span key={w} className="write-on__word" aria-hidden="true">
            {Array.from(word).map((char, c) => {
              const i = index;
              index += 1;
              return (
                <span
                  key={c}
                  className="write-on__char"
                  style={{ animationDelay: `${(delay + i * step).toFixed(3)}s` }}
                >
                  {char}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
};

export default WriteOn;
