import { zodResolver } from '@hookform/resolvers/zod';
import { loginRequestSchema } from '@motorent/contracts/auth';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import type { z } from 'zod';
import { useDynamicTranslations } from '~/i18n/use-dynamic-translations';
import { errorMessage } from '~/lib/http/error-message';
import { safeNextPath } from '~/lib/http/safe-next-path';
import { SESSION_EXPIRED_PARAM } from '../../model/login-url';
import { SESSION_QUERY_KEY } from '../../model/session-query';
import { useLogin } from '../../model/use-login';
import { useSession } from '../../model/use-session';

type LoginInput = z.input<typeof loginRequestSchema>;
type LoginOutput = z.output<typeof loginRequestSchema>;

/** Sign-in form: validates with the contract schema, then goes to the safe `?next` path. */
export function useLoginPage() {
  const t = useDynamicTranslations();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useLogin();
  const session = useSession();
  const queryClient = useQueryClient();
  const nextPath = safeNextPath(searchParams.get('next'));
  const sessionExpired = searchParams.get(SESSION_EXPIRED_PARAM) === '1';

  // Sent here because the session ran out mid-use (useSessionExpiry): forget the user it left.
  useEffect(() => {
    if (sessionExpired) queryClient.setQueryData(SESSION_QUERY_KEY, null);
  }, [sessionExpired, queryClient]);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginInput, unknown, LoginOutput>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login.mutateAsync(values);
      await navigate(nextPath, { replace: true });
    } catch (error) {
      setFormError(errorMessage(t, error));
    }
  });

  return {
    form,
    onSubmit,
    formError,
    isSubmitting: login.isPending,
    sessionExpired,
    /** Already signed in (and not in the middle of signing in): where to go instead. */
    redirectTo: session.user !== null && !login.isPending && !sessionExpired ? nextPath : null,
  };
}
