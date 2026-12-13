/**
 * Structured data for search engines. JSON.stringify keeps quotes and backslashes safe; every "<" is
 * escaped as well, so text from the shop (a name with "</script>") cannot end the script early.
 */
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
