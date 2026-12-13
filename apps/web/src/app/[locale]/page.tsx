import { setRequestLocale } from 'next-intl/server';
import { HomePlaceholder } from '~/features/site/components/home-placeholder';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HomePlaceholder />;
}
