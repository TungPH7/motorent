import { useLocation } from 'react-router';

/** Prints the current path and query, so a test can assert where a redirect went. */
export function LocationProbe() {
  const location = useLocation();
  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}
