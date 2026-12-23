import type { ApiToken } from '@motorent/contracts/api-tokens';
import { useToast } from '~/components/ui/toast/use-toast';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { useRevokeApiToken } from '~/lib/users/api-tokens-query';

/** Revokes one token; the list refreshes, the dialog closes. */
export function useRevokeTokenDialog(userId: string, token: ApiToken, onClose: () => void) {
  const t = useDynamicTranslations();
  const toast = useToast();
  const mutation = useRevokeApiToken(userId);
  const confirm = async () => {
    try {
      await mutation.mutateAsync(token.id);
      toast.show(t('users.apiTokens.revokedToast', { name: token.name }), 'info');
      onClose();
    } catch (error) {
      toast.show(errorMessage(t, error), 'error');
    }
  };
  return { confirm, isRevoking: mutation.isPending };
}
