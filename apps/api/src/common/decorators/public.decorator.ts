import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Marks a route public: JwtAuthGuard lets it through without a session (deny by default). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
