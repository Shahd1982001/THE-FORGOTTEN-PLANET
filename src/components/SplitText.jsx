/**
 * Minimal text splitter for masked reveals.
 *  - by="chars": every character is an inline-block `.char` inside an overflow-hidden `.word`
 *  - by="words": every word is an overflow-hidden `.word` wrapping a `.word__inner`
 * The original text is exposed to assistive tech through aria-label.
 */
export default function SplitText({ text, as: Tag = 'span', by = 'chars', className = '' }) {
  const words = text.split(' ').filter(Boolean);

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, wi) => (
        <span key={`${word}-${wi}`} aria-hidden="true">
          {by === 'chars' ? (
            <span className="word">
              {Array.from(word).map((ch, ci) => (
                <span key={ci} className="char">
                  {ch}
                </span>
              ))}
            </span>
          ) : (
            <span className="word word--mask">
              <span className="word__inner">{word}</span>
            </span>
          )}
          {wi < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
