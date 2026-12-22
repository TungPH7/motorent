'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { NO_LANGUAGE_TARGETS, type LanguageTargets } from '~/lib/i18n/language-targets';

const LanguageTargetsContext = createContext<LanguageTargets>(NO_LANGUAGE_TARGETS);

/** Tells the language links where a page with a slug per language is in each language. */
export function LanguageTargetsProvider({
  targets,
  children,
}: {
  targets: LanguageTargets;
  children: ReactNode;
}) {
  return <LanguageTargetsContext value={targets}>{children}</LanguageTargetsContext>;
}

export function useLanguageTargets(): LanguageTargets {
  return useContext(LanguageTargetsContext);
}
