import type { BikeColor } from '@motorent/contracts/bike-colors';

/** The class of each colour in paint-tokens.module.css, which sets `--paint-color` and its light. */
export const PAINT_CLASS = {
  RED: 'red',
  WHITE: 'white',
  BLACK: 'black',
  GREY: 'grey',
  SILVER: 'silver',
  BLUE: 'blue',
  GREY_BLUE: 'greyBlue',
  GREEN: 'green',
  YELLOW: 'yellow',
  ORANGE: 'orange',
  BROWN: 'brown',
  PINK: 'pink',
  CREAM: 'cream',
} as const satisfies Record<BikeColor, string>;
