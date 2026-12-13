import { HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import type { Contract } from '@motorent/contracts/contracts';
import type { SavedContract } from './contracts.service';

/** 201 for a new record, 200 when the same request was saved before. */
export function answer(saved: SavedContract, response: Response): Contract {
  response.status(saved.created ? HttpStatus.CREATED : HttpStatus.OK);
  return saved.contract;
}
