import { notFound } from 'next/navigation';

/**
 * Any path no page matches, and every unknown prefix the proxy rewrites to /en/<path>: the site's
 * own 404, inside the layout (with its lang), answered with status 404.
 */
export default function CatchAllPage(): never {
  notFound();
}
