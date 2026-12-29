import { GUIDE_AUTHOR_MAX, type GuideDetails as Guide } from '@motorent/contracts/articles';
import { useTranslations } from 'use-intl';
import { Button } from '~/components/ui/button/button';
import { Card } from '~/components/ui/card/card';
import { SelectField } from '~/components/ui/select-field/select-field';
import { TextField } from '~/components/ui/text-field/text-field';
import styles from './guide-details.module.css';
import { useGuideDetails } from './use-guide-details';

export interface GuideDetailsProps {
  articleId: string;
  guide: Guide;
  onSaved: () => void;
}

/** The topic and author of a guide; a writer only reads them. */
export function GuideDetails({ articleId, guide, onSaved }: GuideDetailsProps) {
  const t = useTranslations();
  const { form, onSubmit, isSaving, canEdit, topics } = useGuideDetails(articleId, guide, onSaved);
  const { errors } = form.formState;
  return (
    <Card title={t('content.guide.title')} aria-label={t('content.guide.title')}>
      <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
        <div className={styles.fields}>
          <SelectField
            label={t('audit.fields.topic')}
            disabled={!canEdit}
            error={errors.topic?.message}
            {...form.register('topic')}
          >
            <option value="">{t('content.guide.chooseTopic')}</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {t(`audit.values.${topic}`)}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('audit.fields.authorName')}
            hint={t('content.guide.authorHint')}
            maxLength={GUIDE_AUTHOR_MAX}
            autoComplete="off"
            disabled={!canEdit}
            error={errors.authorName?.message}
            {...form.register('authorName')}
          />
        </div>
        {canEdit && (
          <div className={styles.actions}>
            <Button variant="ghost" type="submit" loading={isSaving}>
              {t('common.save')}
            </Button>
            <p className={styles.note}>{t('content.guide.liveNote')}</p>
          </div>
        )}
      </form>
    </Card>
  );
}
