import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { heavyTextEm } from '~/lib/format/text-fit';
import { GiantTitle } from './giant-title';
import { Headline } from './headline';
import { colourPlace, HEADLINE_PLACES } from './headline-places';

const show = (title: string) => {
  render(<Headline as="h2" title={title} />);
  return screen.getByRole('heading', { level: 2, name: title });
};

describe('Headline', () => {
  it('says how wide its widest word is, so that no column cuts it', () => {
    const word = Number(show('Le petit‑déjeuner à moto').style.getPropertyValue('--paper-word-em'));
    expect(word).toBeCloseTo(heavyTextEm('petit‑déjeuner'), 1);
  });

  it('counts a word with hyphens in parts: the line may break after each', () => {
    const word = Number(show('Twist-and-go').style.getPropertyValue('--paper-word-em'));
    expect(word).toBeCloseTo(heavyTextEm('Twist-'), 1);
  });

  it('says nothing for a language that breaks a line between any two letters', () => {
    expect(show('ハイヴァン峠をらくに走る').style.getPropertyValue('--paper-word-em')).toBe('');
    expect(show('海云关，轻松骑行').style.getPropertyValue('--paper-word-em')).toBe('');
    expect(show('하이반 고개').style.getPropertyValue('--paper-word-em')).not.toBe('');
  });

  it('holds no room of its own: its size follows its column, an empty line would be there for good', () => {
    expect(show('Hai Van Pass').querySelector('[data-words]')).toBeNull();
    render(<GiantTitle title="Food and going out" />);
    const giant = screen.getByRole('heading', { level: 1, name: 'Food and going out' });
    expect(giant.querySelector('[data-words]')).toBeNull();
  });

  it('is a little smaller where the device’s face would break it elsewhere, on that page alone', () => {
    const place = colourPlace('narrow', {
      isRest: true,
      isParked: false,
      isLong: false,
      isLone: false,
    });
    const title = 'Lanes, lights and helmets: the rules in short';
    render(<Headline as="h2" title={title} place={place} />);
    const { style } = screen.getByRole('heading', { name: title });
    const wide = Number(style.getPropertyValue('--paper-steady-wide'));
    expect(wide).toBeGreaterThanOrEqual(0.94);
    expect(wide).toBeLessThan(1);
    expect(style.getPropertyValue('--paper-steady-phone')).toBe('');
  });

  it('is as large as drawn where every face breaks it into the same lines', () => {
    render(<Headline as="h2" title="Quick answers" place={HEADLINE_PLACES.topicFoot} />);
    const { style } = screen.getByRole('heading', { name: 'Quick answers' });
    expect(style.getPropertyValue('--paper-steady-phone')).toBe('');
    expect(style.getPropertyValue('--paper-steady-wide')).toBe('');
  });

  it('marks a long title, which is set smaller', () => {
    expect(show('A long title. '.repeat(7).trim())).toHaveAttribute('data-length', 'long');
    expect(show('Short')).not.toHaveAttribute('data-length');
  });
});
