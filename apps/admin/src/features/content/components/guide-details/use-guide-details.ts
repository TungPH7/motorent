import {
  GUIDE_TOPICS,
  guideDetailsSchema,
  guideTopicSchema,
  type GuideDetails,
  type GuideTopic,
} from '@motorent/contracts/articles';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '~/components/ui/toast/use-toast';
import { useSession } from '~/features/auth/model/use-session';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { applyServerErrors } from '~/lib/forms/apply-server-errors';
import { formResolver } from '~/lib/forms/form-resolver';
import { ApiError } from '~/lib/http/api-error';
import { errorMessage } from '~/lib/http/error-message';
import { articlesApi } from '../../api/articles-api';
import { articleKey } from '../../model/articles-query';

/** A select has no null: '' stands for "no topic yet" and is sent as null. */
const guideFormSchema = guideDetailsSchema.extend({
  topic: z
    .union([z.literal(''), guideTopicSchema])
    .transform((value) => (value === '' ? null : value)),
});

export interface GuideFormValues {
  topic: GuideTopic | '';
  authorName: string;
}

const formValuesOf = (guide: GuideDetails): GuideFormValues => ({
  topic: guide.topic ?? '',
  authorName: guide.authorName,
});

/**
 * The topic and author of a saved guide, with a save of their own: they belong to the article, not
 * to a tab, so saving them leaves the typing in the tabs alone. Only the owner may change them.
 */
export function useGuideDetails(articleId: string, guide: GuideDetails, onSaved: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const form: UseFormReturn<GuideFormValues, unknown, GuideDetails> = useForm({
    resolver: formResolver<GuideFormValues, GuideDetails>(guideFormSchema),
    values: formValuesOf(guide),
    resetOptions: { keepDirtyValues: true },
  });
  const saving = useMutation({
    mutationFn: (body: GuideDetails) => articlesApi.setGuide(articleId, body),
  });

  const onSubmit = form.handleSubmit(async (body) => {
    const sent = form.getValues();
    try {
      const saved = await saving.mutateAsync(body);
      queryClient.setQueryData(articleKey(saved.id), saved);
      const typed = form.getValues();
      // What was typed while the request ran stays; else the fields show what was stored.
      if (
        saved.guide !== null &&
        typed.topic === sent.topic &&
        typed.authorName === sent.authorName
      ) {
        form.reset(formValuesOf(saved.guide), { keepDirtyValues: false });
      }
      toast.show(t('content.guide.saved'), 'info');
      // The publish bar asks for a topic: saving only the author does not answer it.
      if (saved.guide !== null && saved.guide.topic !== null) onSaved();
    } catch (error) {
      // A guide on the web keeps its topic: the publish wording of that code would not fit here.
      if (error instanceof ApiError && error.fieldErrors.some(({ field }) => field === 'topic')) {
        form.setError('topic', { type: 'server', message: t('content.guide.topicOnWeb') });
      } else if (!applyServerErrors(form, error, t)) {
        toast.show(errorMessage(t, error), 'error');
      }
    }
  });

  return {
    form,
    onSubmit,
    isSaving: saving.isPending,
    canEdit: user?.role === 'OWNER',
    topics: GUIDE_TOPICS,
  };
}
