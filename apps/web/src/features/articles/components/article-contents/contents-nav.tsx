'use client';

import { useReadingSection, type ContentsItem } from './use-reading-section';

/** The classes of the parts (article-contents.module.css). */
export type ContentsStyles = Partial<
  Record<'phone' | 'summary' | 'chevron' | 'wide' | 'title' | 'list' | 'link' | 'text', string>
>;

export interface ContentsNavProps {
  /** "In this guide", already translated (the `guides` messages stay on the server). */
  title: string;
  items: readonly ContentsItem[];
  /**
   * From the server part: a stylesheet imported on this side of the boundary would be one more
   * request before the page's first paint (scripts/check-stylesheets.mjs).
   */
  styles: ContentsStyles;
}

/** The links of the contents list, the section being read marked: that part takes JavaScript. */
export function ContentsNav({ title, items, styles }: ContentsNavProps) {
  const current = useReadingSection(items);
  const list = (
    <ol role="list" className={styles.list}>
      {items.map(({ id, text }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className={styles.link}
            data-text={text}
            aria-current={id === current ? 'true' : undefined}
          >
            <span className={styles.text}>{text}</span>
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <nav aria-label={title}>
      <details className={styles.phone}>
        <summary className={styles.summary}>
          {title}
          <svg className={styles.chevron} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
            <path d="M3 6l6 6 6-6" />
          </svg>
        </summary>
        {list}
      </details>
      <div className={styles.wide}>
        <p className={styles.title}>{title}</p>
        {list}
      </div>
    </nav>
  );
}
