import { z } from 'zod';

/** The colours a bike can have; each app names them in its own language. */
export const BIKE_COLORS = [
  'RED',
  'WHITE',
  'BLACK',
  'GREY',
  'SILVER',
  'BLUE',
  'GREY_BLUE',
  'GREEN',
  'YELLOW',
  'ORANGE',
  'BROWN',
  'PINK',
  'CREAM',
] as const;
export type BikeColor = (typeof BIKE_COLORS)[number];
export const bikeColorSchema = z.enum(BIKE_COLORS);
