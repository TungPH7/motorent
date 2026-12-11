// Must stay the first import: it configures zod before any schema is built.
import '~/lib/zod/configure-zod';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createTranslator } from 'use-intl';
import { z } from 'zod';
import { Providers } from '~/app/providers';
import { AppRouter } from '~/app/router';
import { LOCALE } from '~/config/app-config';
import messages from '~/i18n/messages/vi.json';
import { createZodErrorMap, type Translate } from '~/i18n/zod-error-map';
import '~/styles/global.css';

const translator = createTranslator({ locale: LOCALE, messages });
// Validation messages in Vietnamese for every zod schema, including those of @motorent/contracts.
z.config({ customError: createZodErrorMap(translator as unknown as Translate) });

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Providers>
        <AppRouter />
      </Providers>
    </StrictMode>,
  );
}
