import styles from './sign-posts.module.css';

/** The two steel posts a sign stands on. The sign's own class says where. */
export function SignPosts({ className = '' }: { className?: string | undefined }) {
  return <span className={`${styles.posts} ${className}`} aria-hidden="true" />;
}
