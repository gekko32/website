import { defineMiddleware, sequence } from 'astro:middleware';
import { getLocaleFromCookie, defaultLocale, type Locale } from './i18n/index';
import { loggingMiddleware } from './middleware/logging';
import { resolveRedirect } from './middleware/redirect-map';
import { testschnittstelleGesperrt } from './lib/billing-testschutz';
import { englischUmleitung } from './lib/auftritt-wege';

const VALID_LOCALES: Locale[] = ['de', 'en'];

const localeMiddleware = defineMiddleware(async (context, next) => {
  const cookieHeader = context.request.headers.get('cookie') ?? undefined;
  const cookieLocale = getLocaleFromCookie(cookieHeader);
  const brand = process.env.BRAND_ID ?? process.env.BRAND ?? 'mentolder';
  // mentolder: nur Deutsch (Befund M3); ein altes locale-Cookie schaltet nichts mehr um.
  const locale = brand !== 'mentolder' && cookieLocale && VALID_LOCALES.includes(cookieLocale) ? cookieLocale : defaultLocale;
  context.locals.locale = locale;
  return next();
});

const redirectMiddleware = defineMiddleware(async (context, next) => {
  const target = resolveRedirect(context.url.pathname);
  if (target) return context.redirect(target, 301);
  const brand = process.env.BRAND_ID ?? process.env.BRAND ?? 'mentolder';
  const deutsch = englischUmleitung(brand, context.url.pathname);
  if (deutsch) return context.redirect(deutsch, 301);
  return next();
});

// T003036: Im sdlc-Build leitet / auf das Cockpit um, damit ein fail-closed
// auf / zurückgefallener returnTo nicht in Astros Default-404 endet. Der
// Check auf process.env erfolgt pro Request, nicht beim Modul-Laden — sonst
// ließe sich die Stufe nicht mit vi.stubEnv testen.
const sdlcRootRedirect = defineMiddleware(async (context, next) => {
  if (process.env.BUILD_TARGET === 'sdlc' && context.url.pathname === '/') {
    return context.redirect('/sdlc/cockpit', 302);
  }
  return next();
});

// Schutz der Live-Daten (Vorfall 21.10.2026): Test-Schnittstellen, die Daten löschen oder
// anlegen, sind ohne SYSTEMTEST_FREIGABE=ja gesperrt (siehe lib/billing-testschutz.ts).
const testschutz = defineMiddleware(async (context, next) => {
  if (testschnittstelleGesperrt(context.url.pathname)) {
    return new Response(JSON.stringify({ error: 'Test-Schnittstellen sind auf diesem Server gesperrt.' }), {
      status: 403, headers: { 'Content-Type': 'application/json' },
    });
  }
  return next();
});

export const onRequest = sequence(loggingMiddleware, testschutz, sdlcRootRedirect, redirectMiddleware, localeMiddleware);
