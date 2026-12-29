import type { ChatApp } from '@motorent/contracts/chat';
import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import type { useTranslations } from 'next-intl';
import { firstUnit } from '~/lib/bikes/first-unit';
import { modelStatus } from '~/lib/bikes/model-status';
import { posterMark, type PosterContext } from '~/lib/bikes/poster-mark';
import type { PosterPalette } from '~/lib/bikes/poster-order';
import { shortName } from '~/lib/bikes/short-name';
import { modelAsk, unitViews, type UnitView } from '~/lib/bikes/unit-view';
import { CHAT_MARKS_URL } from '~/lib/chat/chat-marks';
import type { ChatButtons } from '~/lib/chat/chat-buttons';
import { siteChatButtons } from '~/lib/chat/site-chat-buttons';
import { availabilityView } from '~/lib/format/availability';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';
import { FULL_ROWS } from '../paint-card/full-rows';

/** What the poster says and shows of the bike in it. */
export interface StageFace extends Pick<
  UnitView,
  'line' | 'ask' | 'gone' | 'mark' | 'photo' | 'box'
> {
  /** The picture's name: "VinFast Evo, Red". */
  picture: string;
  /** What a screen reader hears when the bike in the poster changes. */
  announce: string;
  /** Where the button leads: a chat about this bike, or a call; null for WeChat, which has no link. */
  href: string | null;
}

/** One bike of the model: its row in the paint card, and its poster. */
export interface StageUnit
  extends
    StageFace,
    Pick<
      UnitView,
      | 'key'
      | 'color'
      | 'colorName'
      | 'year'
      | 'title'
      | 'label'
      | 'plate'
      | 'plateLines'
      | 'status'
      | 'shortStatus'
    > {
  /** "The shape of a VinFast Evo in blue paint"; null for a bike with a photo, or with no paint. */
  outline: string | null;
}

/** How the button reaches the shop. */
export interface StageContact {
  /** Null for a phone call. */
  app: ChatApp | null;
  /** Its mark in the site's file of marks. */
  mark: string;
  /** The line under the button. */
  note: string;
  /** The chat opens with the bike already in the message. */
  prefilled: boolean;
  wechat: ChatButtons['wechat'];
  shopName: string;
}

/** The rows a phone keeps folded behind a button. */
export interface StageFold {
  /** "Show 5 more". */
  text: string;
  /** "2 free today". */
  status: string;
  anyFree: boolean;
}

/** Everything the top of a model's page shows, already in the page's language. */
export interface StageView {
  name: string;
  /** The giant word behind the bike. */
  word: string;
  palette: PosterPalette;
  price: string;
  /** "a day, ≈ US$6". */
  perDay: string;
  /** "Pick your Evo". */
  title: string;
  /** "3 of 4 free today". */
  count: string;
  units: StageUnit[];
  /** The place of the bike the poster starts with. */
  start: number;
  fold: StageFold | null;
  /** The model itself, while the api lists no bikes; null when it does. */
  model: StageFace | null;
  /** The photo whose map gives the shape of a bike without one; null when there is no map. */
  shape: { photo: ModelPhoto; box: MaskBox } | null;
  /** "No photo yet". */
  noPhoto: string;
  /** Null when the shop has no chat app and no phone: there is no button then. */
  contact: StageContact | null;
}

export interface StageContext extends PosterContext {
  site: PublicSite;
  chat: ReturnType<typeof useTranslations<'chat'>>;
  shopName: string;
  palette: PosterPalette;
  /** The plate the page is opened at (`?bike=`); null without one. */
  bike: string | null;
}

/** The button's way to the shop for one message: the page's first chat app, else the phone. */
function reach(message: string, { site, locale }: StageContext) {
  const buttons = siteChatButtons(site, locale, message);
  const [first] = buttons.main;
  if (first) return { app: first.app, href: first.href, wechat: buttons.wechat };
  return buttons.call === null ? null : { app: null, href: buttons.call, wechat: null };
}

/** Some apps' links take no text: the line under the button must not promise one. */
const carries = (href: string | null, message: string): boolean =>
  href !== null && href.includes(encodeURIComponent(message));

function stageContact(message: string, context: StageContext): StageContact | null {
  const { t, chat, shopName } = context;
  const way = reach(message, context);
  if (way === null) return null;
  const prefilled = carries(way.href, message);
  const note =
    way.app === null
      ? t('pick.calls')
      : t(prefilled ? 'pick.opens' : 'pick.opensPlain', { app: chat(`apps.${way.app}`) });
  return {
    app: way.app,
    mark: `${CHAT_MARKS_URL}#${way.app ?? 'CALL'}`,
    note,
    prefilled,
    wechat: way.app === 'WECHAT' ? way.wechat : null,
    shopName,
  };
}

function stageUnit(
  { message, ...unit }: UnitView,
  model: PublicBikeModel,
  hasShape: boolean,
  context: StageContext,
): StageUnit {
  const { t } = context;
  const { photo, color, colorName } = unit;
  const picture =
    photo?.color && colorName
      ? t('pick.photo', { model: model.name, paint: colorName })
      : model.name;
  return {
    ...unit,
    picture,
    announce: photo === null ? t('pick.notInPicture') : t('pick.inPicture', { bike: picture }),
    href: reach(message, context)?.href ?? null,
    outline:
      photo === null && color !== null && hasShape
        ? t('pick.outline', { model: model.name, paint: t(`colors.withBike.${color}`) })
        : null,
  };
}

/** The model as its page showed it before the api listed its bikes: no colour, no plate. */
function modelFace(model: PublicBikeModel, message: string, context: StageContext): StageFace {
  const { locale, now, boxes, t } = context;
  const { key, values } = availabilityView(model.availability, locale, now);
  const photo = modelPhotos(model)[0] ?? null;
  return {
    line: t(`status.${key}`, values),
    ask: modelAsk(model, context),
    gone: model.availability.status !== 'AVAILABLE_TODAY',
    mark: posterMark(model.availability, context),
    photo,
    box: photo === null ? null : (boxes[photo.src] ?? null),
    picture: model.name,
    announce: '',
    href: reach(message, context)?.href ?? null,
  };
}

/** The photo whose depth map gives the model's shape: the first one that has been read. */
function modelShape(
  model: PublicBikeModel,
  { boxes }: Pick<PosterContext, 'boxes'>,
): StageView['shape'] {
  for (const photo of modelPhotos(model)) {
    const box = boxes[photo.src];
    if (photo.depthSrc !== null && box) return { photo, box };
  }
  return null;
}

export function stageView(model: PublicBikeModel, context: StageContext): StageView {
  const { locale, rates, now, t, chat, palette, bike } = context;
  const shape = modelShape(model, context);
  const views = unitViews(model, context);
  const asked = views.findIndex(({ plate }) => plate === bike);
  const rest = views.slice(FULL_ROWS);
  const free = rest.filter(({ gone }) => !gone).length;
  const short = shortName(model.name);
  const estimate = formatEstimate(model.dayVnd, locale, rates, now);
  const modelMessage = chat('prefillBike', { bike: model.name });
  return {
    name: model.name,
    word: short.toUpperCase(),
    palette,
    price: formatVnd(model.dayVnd),
    perDay: estimate === null ? t('poster.perDay') : t('poster.perDayEstimate', { estimate }),
    title: t('pick.title', { model: short }),
    count: modelStatus(model, context),
    units: views.map((view) => stageUnit(view, model, shape !== null, context)),
    start: asked === -1 ? firstUnit(views) : asked,
    fold:
      rest.length === 0
        ? null
        : {
            text: t('pick.showMore', { count: rest.length }),
            status: t('pick.moreFree', { free }),
            anyFree: free > 0,
          },
    model: views.length === 0 ? modelFace(model, modelMessage, context) : null,
    shape,
    noPhoto: t('pick.noPhoto'),
    contact: stageContact(views[0]?.message ?? modelMessage, context),
  };
}
