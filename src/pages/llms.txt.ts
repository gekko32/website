import type { APIRoute } from 'astro';
import { siteOrigin } from '../lib/site-origin';
import { getEffectiveServices } from '../lib/content';
import { bundleSeo, bundleGeschichten } from '../lib/content-bundle';

// llms.txt (Befund M6, 11.12.2026): kurze Übersicht für KI-Suchdienste, nur für mentolder.
// Alle Texte kommen aus den gepflegten Inhalten (seo.json, services.json, geschichten.json),
// damit nichts doppelt gepflegt werden muss.
export const GET: APIRoute = async () => {
  const brand = process.env.BRAND_ID ?? process.env.BRAND ?? 'mentolder';
  if (brand !== 'mentolder') return new Response('Not found', { status: 404 });

  const origin = siteOrigin() || 'https://web.localhost';
  const seo = bundleSeo(brand);
  const services = (await getEffectiveServices()).filter((s) => !s.hidden);
  const geschichten = bundleGeschichten(brand)
    .filter((g) => g.sichtbar !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const zeilen: string[] = [
    '# mentolder',
    '',
    `> ${seo.descriptions?.home ?? ''}`,
    '',
    '## Bereiche',
    ...services.map((s) => `- [${s.title}](${origin}/${s.slug}): ${s.pageContent?.seoDescription ?? s.description}`),
    '',
    '## Geschichten',
    ...geschichten.map((g) => `- [${g.title}](${origin}/geschichten/${g.slug}): ${g.teaser}`),
    '',
    '## Über mentolder',
    `- [Über mich](${origin}/ueber-mich): ${seo.descriptions?.['ueber-mich'] ?? ''}`,
    `- [Referenzen](${origin}/referenzen): ${seo.descriptions?.referenzen ?? ''}`,
    `- [Häufige Fragen](${origin}/faq): ${seo.descriptions?.faq ?? ''}`,
    `- [Kontakt](${origin}/kontakt): ${seo.descriptions?.kontakt ?? ''}`,
    '',
  ];

  return new Response(zeilen.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
