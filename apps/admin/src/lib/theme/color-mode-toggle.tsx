import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'use-intl';
import { IconButton } from '~/components/ui/button/icon-button';
import { useColorMode } from './use-color-mode';

export function ColorModeToggle() {
  const t = useTranslations('shell');
  const { mode, toggle } = useColorMode();
  const Icon = mode === 'dark' ? Sun : Moon;
  return (
    <IconButton label={mode === 'dark' ? t('toLight') : t('toDark')} onClick={toggle}>
      <Icon aria-hidden="true" />
    </IconButton>
  );
}
