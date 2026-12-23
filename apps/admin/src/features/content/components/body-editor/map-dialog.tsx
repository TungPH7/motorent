import { ARTICLE_LINK_MAX, ARTICLE_MAP_LABEL_MAX } from '@motorent/contracts/article-body';
import { useId } from 'react';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { TextField } from '~/components/ui/text-field/text-field';
import { EditorDialog } from '../editor-dialog/editor-dialog';
import styles from './map-dialog.module.css';
import { MAP_ZOOM_CHOICE_NAMES, useMapDialog, type MapChoice } from './use-map-dialog';

export interface MapDialogProps {
  open: boolean;
  onApply: (map: MapChoice) => void;
  onClose: () => void;
}

function MapForm({ onApply, onClose }: Omit<MapDialogProps, 'open'>) {
  const t = useTranslations('content.editor.map');
  const tCommon = useTranslations('common');
  const dialog = useMapDialog(onApply);
  const groupName = useId();
  return (
    <div className={styles.form}>
      <TextField
        label={t('point')}
        hint={t('pointHint')}
        error={dialog.badPoint ? t('badPoint') : undefined}
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={ARTICLE_LINK_MAX}
        value={dialog.point}
        onChange={(event) => dialog.changePoint(event.target.value)}
        onKeyDown={dialog.onKeyDown}
      />
      <TextField
        label={t('label')}
        type="text"
        autoComplete="off"
        maxLength={ARTICLE_MAP_LABEL_MAX}
        value={dialog.label}
        onChange={(event) => dialog.changeLabel(event.target.value)}
        onKeyDown={dialog.onKeyDown}
      />
      <fieldset className={styles.zooms}>
        <legend className={styles.zoomsLabel}>{t('zoom')}</legend>
        <div className={styles.zoomChoices}>
          {MAP_ZOOM_CHOICE_NAMES.map((name) => (
            <label key={name} className={styles.zoom}>
              <input
                className={styles.radio}
                type="radio"
                name={groupName}
                checked={dialog.zoom === name}
                onChange={() => dialog.changeZoom(name)}
              />
              {t(`zooms.${name}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          {tCommon('cancel')}
        </Button>
        <Button variant="accent" onClick={dialog.apply}>
          {t('insert')}
        </Button>
      </div>
    </div>
  );
}

/** Asks for the point of a map (coordinates or a Google Maps link), its name and its zoom. */
export function MapDialog({ open, ...form }: MapDialogProps) {
  const t = useTranslations('content.editor.toolbar');
  return (
    <EditorDialog open={open} onClose={form.onClose} title={t('map')}>
      <MapForm {...form} />
    </EditorDialog>
  );
}
