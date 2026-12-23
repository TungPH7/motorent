import { describe, expect, it } from 'vitest';
import { parseYouTubeId } from './youtube-id';

const ID = 'dQw4w9WgXcQ';

describe('parseYouTubeId', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}&list=PL123&t=30`, ID],
    [`https://youtu.be/${ID}?t=30`, ID],
    [`https://www.youtube.com/shorts/${ID}`, ID],
    [`https://m.youtube.com/watch?v=${ID}`, ID],
    [`https://www.youtube.com/embed/${ID}`, ID],
    [`https://www.youtube-nocookie.com/embed/${ID}`, ID],
    [`  ${ID}  `, ID],
    ['https://www.youtube.com/playlist?list=PL123', null],
    ['https://vimeo.com/123456', null],
    ['https://www.youtube.com/watch?v=short', null],
    ['', null],
  ])('reads %j as %j', (text, expected) => {
    expect(parseYouTubeId(text)).toBe(expected);
  });
});
