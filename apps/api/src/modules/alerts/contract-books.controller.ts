import { Body, Controller, Get, HttpStatus, Param, Post, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  createContractBookRequestSchema,
  voidPaperNumberRequestSchema,
  type ContractBook,
  type ContractBookList,
  type CreateContractBookRequest,
  type VoidPaperNumberRequest,
} from '@motorent/contracts/alerts';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthUser } from '../auth/types/jwt-payload';
import { Action } from '../authz/casl-ability.factory';
import { CheckPolicies } from '../authz/check-policies.decorator';
import { ContractBooksService } from './contract-books.service';

/** Cuốn hợp đồng (ADM-SET04), owner only. */
@ApiTags('Contract books')
@ApiCookieAuth()
@Controller({ path: 'contract-books', version: '1' })
export class ContractBooksController {
  constructor(private readonly books: ContractBooksService) {}

  @Get()
  @CheckPolicies((ability) => ability.can(Action.Read, 'ContractBook'))
  @ApiOperation({ summary: 'The printed books, with used, skipped and voided numbers.' })
  list(): Promise<ContractBookList> {
    return this.books.list();
  }

  @Post()
  @CheckPolicies((ability) => ability.can(Action.Create, 'ContractBook'))
  @ApiOperation({ summary: 'A new printed book; 409 when it overlaps one with the same letters.' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createContractBookRequestSchema)) body: CreateContractBookRequest,
  ): Promise<ContractBook> {
    return this.books.create(user.userId, body);
  }

  @Post(':id/voids')
  @CheckPolicies((ability) => ability.can(Action.Update, 'ContractBook'))
  @ApiOperation({ summary: 'Void a sheet with a reason: 201, or 200 when voided already.' })
  async voidNumber(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(voidPaperNumberRequestSchema)) body: VoidPaperNumberRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ContractBook> {
    const saved = await this.books.voidNumber(user.userId, id, body);
    response.status(saved.created ? HttpStatus.CREATED : HttpStatus.OK);
    return saved.book;
  }
}
