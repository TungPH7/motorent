import { Injectable } from '@nestjs/common';

/** Source of the current time; injected so tests can pin it. */
export abstract class Clock {
  abstract now(): Date;
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
