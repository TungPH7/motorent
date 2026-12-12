import { useParams } from 'react-router';
import { useCustomer } from '~/lib/customers/customers-query';

/** /customers/new adds a customer; /customers/:id edits one and keeps their drivers. */
export function useCustomerFormPage() {
  const { id } = useParams();
  const query = useCustomer(id);
  return {
    mode: id === undefined ? ('create' as const) : ('edit' as const),
    customer: query.data,
    isLoading: id !== undefined && query.isPending,
    notFound: id !== undefined && query.isError,
  };
}
