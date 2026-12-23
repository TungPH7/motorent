import { linkHrefSchema } from '@motorent/contracts/article-body';
import StarterKit from '@tiptap/starter-kit';
import { Callout } from './callout-node';
import { ArticleChatButtons } from './chat-buttons-node';
import { ArticleImage } from './image-node';
import { ArticleMap } from './map-node';
import { ListDepthLimit } from './list-depth-limit';
import { ArticleListItem } from './list-item-node';
import { ShopValue } from './shop-value-node';
import { ArticleVideo } from './video-node';

/** H1 is the title of the article; the text has two levels under it. */
export const HEADING_LEVELS = [2, 3] as const;

/**
 * What the editor can write, and no more: the api refuses anything else. StarterKit is cut down to
 * paragraphs, two heading levels, bold, italic, links, the two lists, line breaks and undo.
 */
export const EDITOR_EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [...HEADING_LEVELS] },
    link: {
      openOnClick: false,
      autolink: false,
      linkOnPaste: false,
      // The api's own rule: a link the api would refuse cannot be made here.
      isAllowedUri: (href) => linkHrefSchema.safeParse(href).success,
    },
    // The editor's own item keeps lists to paragraphs and lists.
    listItem: false,
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    dropcursor: false,
    trailingNode: false,
  }),
  ArticleListItem,
  ListDepthLimit,
  Callout,
  ArticleImage,
  ArticleVideo,
  ArticleMap,
  ArticleChatButtons,
  ShopValue,
];
