import { useQuery } from '@tanstack/react-query';
import { articlesApi } from '../api/articles-api';
import { SHOP_VALUES_KEY } from './articles-query';

/** The numbers an article can take from A2, with the value each has now. */
export function useShopValues() {
  return useQuery({ queryKey: SHOP_VALUES_KEY, queryFn: articlesApi.shopValues });
}
