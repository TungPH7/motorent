import { useParams } from 'react-router';
import { useUser } from '../../model/use-users';

/** /users/new creates; /users/:id edits the account with that id. */
export function useUserFormPage() {
  const { id } = useParams();
  const mode: 'create' | 'edit' = id === undefined ? 'create' : 'edit';
  const { user, isLoading } = useUser(id);
  return { mode, user, isLoading: mode === 'edit' && isLoading };
}
