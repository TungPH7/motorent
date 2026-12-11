import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Đánh dấu route công khai — bỏ qua JwtAuthGuard (deny-by-default). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
