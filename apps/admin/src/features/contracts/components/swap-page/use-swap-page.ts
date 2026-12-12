import { useParams } from 'react-router';
import { useContractWithFleet } from '../../model/use-contract-with-fleet';

/** /contracts/:id/swap: the contract and the fleet to choose the new bike from. */
export function useSwapPage() {
  const { id } = useParams();
  return { ...useContractWithFleet(id), id: id ?? '' };
}
