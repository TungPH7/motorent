import type { PublicBikeModel, PublicImage, PublicSite } from '@motorent/contracts/public-site';
import { getImageProps } from 'next/image';
import { serverEnv } from '~/config/env/server-env';
import type { Locale } from '~/config/i18n';
import { cheapestDayVnd } from '~/lib/bikes/cheapest-day-price';
import { heroModel } from '~/lib/bikes/hero-model';
import { shopAvailableToday } from '~/lib/bikes/shop-availability';
import { formatEstimate, formatVnd } from '~/lib/format/money';
import { modelPhotos } from '~/lib/photos/model-photos';
import { photoPath } from '~/lib/photos/photo-path';

/** The phone layout, with the tall photo; the wide one from 48rem up (spec §5.8, responsive). */
export const HERO_TALL_MEDIA = '(max-width: 47.99rem)';
export const HERO_WIDE_MEDIA = '(min-width: 48rem)';

/** The rider photo spans the screen at every width, less the page's margins. */
export const HERO_PHOTO_SIZES = '100vw';
/** The bike photo without a rider photo: the stage's width on a phone, beside the text above. */
export const HERO_BIKE_SIZES = '(min-width: 48rem) 46vw, 100vw';

/**
 * A hero image the api lists without its size (none should: A2 measures every upload) is drawn at
 * the proportions of its slot. The stage crops the photo to its own box in any case.
 */
const UNKNOWN_SIZE = {
  wide: { width: 2400, height: 1350 },
  tall: { width: 1200, height: 1500 },
} as const;

type Shape = keyof typeof UNKNOWN_SIZE;

/** The <img> attributes next/image writes. */
type ImgProps = ReturnType<typeof getImageProps>['props'];

interface HeroImage {
  src: string;
  width: number;
  height: number;
}

/** A <source> of the hero's <picture>: one photo, resized by Next for each screen width. */
export interface HeroSource {
  srcSet: string | undefined;
  sizes: string | undefined;
  width: number;
  height: number;
}

export interface HomeHeroView {
  /**
   * The owner's rider photo, tall below 48rem and wide above; null without one. `only` names the
   * one shape uploaded when it serves both layouts, so the crop keeps what that shape frames.
   */
  photo: { tall: HeroSource; wide: HeroSource; img: ImgProps; only: Shape | null } | null;
  /** Without a rider photo: the hero model's photo, as before plan 5b; null without one. */
  bike: { src: string; alt: string } | null;
  /** The lowest day price, written for the page's language; null when no model has one. */
  price: string | null;
  /** That price in the language's currency ("≈ $6"); null in Vietnamese or without fresh rates. */
  estimate: string | null;
  /** "Available today" shows only when a listed model has a bike today. */
  availableToday: boolean;
}

/** A hero image as the site serves it (/photos/…), with its size; null when it may not serve it. */
function heroImage(image: PublicImage | null, shape: Shape): HeroImage | null {
  if (image === null) return null;
  const src = photoPath(image.url, serverEnv().S3_PUBLIC_BASE_URL);
  if (src === null) return null;
  return {
    src,
    width: image.width ?? UNKNOWN_SIZE[shape].width,
    height: image.height ?? UNKNOWN_SIZE[shape].height,
  };
}

/**
 * The image's attributes as next/image writes them (art direction, Next docs). It is the LCP
 * candidate on most screens: fetched at once and first, without a preload that would take the
 * connection the stylesheets need (the convention of LivingPhoto's `priority`).
 */
function photoProps(image: HeroImage): ImgProps {
  return getImageProps({
    src: image.src,
    width: image.width,
    height: image.height,
    alt: '',
    sizes: HERO_PHOTO_SIZES,
    loading: 'eager',
    fetchPriority: 'high',
  }).props;
}

function source(image: HeroImage, props: ImgProps): HeroSource {
  return { srcSet: props.srcSet, sizes: props.sizes, width: image.width, height: image.height };
}

/**
 * What the home hero shows (spec §5.8): the rider photo, or the hero model's photo without one;
 * the price card's lowest day price, its estimate and today's status. Runs on the server.
 */
export function useHomeHero({
  site,
  models,
  locale,
  now,
}: {
  site: PublicSite;
  models: readonly PublicBikeModel[];
  locale: Locale;
  now: Date;
}): HomeHeroView {
  const wideImage = heroImage(site.homeHero.wide, 'wide');
  const tallImage = heroImage(site.homeHero.tall, 'tall');
  // One photo serves both layouts when the owner uploaded only one: cropped by the stage.
  const wide = wideImage ?? tallImage;
  const tall = tallImage ?? wideImage;
  const cheapest = cheapestDayVnd(models);
  const hero = wide && tall ? null : heroModel(models);
  const heroPhoto = hero ? modelPhotos(hero)[0] : undefined;
  return {
    photo:
      wide && tall
        ? { ...pictureOf(wide, tall), only: onlyShape(wideImage !== null, tallImage !== null) }
        : null,
    bike: hero && heroPhoto ? { src: heroPhoto.src, alt: hero.name } : null,
    price: cheapest === null ? null : formatVnd(cheapest, locale),
    estimate: cheapest === null ? null : formatEstimate(cheapest, locale, site.rates, now),
    availableToday: shopAvailableToday(models),
  };
}

function onlyShape(hasWide: boolean, hasTall: boolean): Shape | null {
  if (hasWide === hasTall) return null;
  return hasWide ? 'wide' : 'tall';
}

function pictureOf(wide: HeroImage, tall: HeroImage) {
  const wideProps = photoProps(wide);
  return { tall: source(tall, photoProps(tall)), wide: source(wide, wideProps), img: wideProps };
}
