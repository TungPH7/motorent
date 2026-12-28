'use client';

import { useMapEmbed } from './use-map-embed';

export interface MapEmbedProps {
  src: string;
  /** What the frame is, for a screen reader. */
  title: string;
  className?: string | undefined;
}

/** Google's map in a frame; the browser loads it when the reader comes near it (`useMapEmbed`). */
export function MapEmbed({ src, title, className }: MapEmbedProps) {
  if (!useMapEmbed()) return null;
  return <iframe src={src} title={title} className={className} loading="lazy" allowFullScreen />;
}
