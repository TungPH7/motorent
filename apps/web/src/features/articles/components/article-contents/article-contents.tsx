import styles from './article-contents.module.css';
import { ContentsNav, type ContentsNavProps } from './contents-nav';

/** One section says nothing the page does not: a list from two on. */
const MIN_SECTIONS = 2;

/**
 * The sections of a guide, as links: on a wide sheet a list that stays in view beside the text, with
 * the section being read marked; on a phone a <details>.
 */
export function ArticleContents({ title, items }: Pick<ContentsNavProps, 'title' | 'items'>) {
  if (items.length < MIN_SECTIONS) return null;
  return <ContentsNav title={title} items={items} styles={styles} />;
}
