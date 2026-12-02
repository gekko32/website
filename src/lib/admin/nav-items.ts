// Definition der Admin-Sidebar-Navigation.
//
// Warum ein eigenes Modul statt eines Objektliterals im Astro-Frontmatter (T003826):
// Der Guard in nav-items.test.ts muss jeden href über REDIRECT_MAP auflösen, um Einträge
// zu erkennen, die im Produktions-Build ins Leere führen (build-target.mjs filtert alle
// /sdlc/-Routen aus dem Manifest). Als importierbares Modul prüft der Test das ERGEBNIS
// der Auflösung; als Astro-Literal bliebe ihm nur ein grep über den Quelltext — genau die
// Prüfform, die den Defekt hat durchrutschen lassen.
//
// Das Modul ist bewusst pur: keine Imports aus DB- oder API-Schichten (S2 — Import-Zyklen).
// Dynamische Werte kommen als Parameter herein, statt hier zu leben.

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** Zusätzliche Pfad-Präfixe, die diesen Eintrag als aktiv markieren. */
  matches?: string[];
  badge?: number;
  external?: boolean;
}

export interface NavSection {
  label?: string;
  items: NavItem[];
}

export interface NavOptions {
  /** Anzahl offener Postfach-Einträge; 0 blendet das Badge aus. */
  inboxPending: number;
  /** Absolute URL des Systembretts (brandabhängig, daher Parameter). */
  brettUrl: string;
  /** Basis-URL von Funk und Audioguide (z. B. https://funk.mentolder.de), ohne Schlüssel (A72). */
  funkUrl: string;
  /** Basis-URL des PDF-Werkzeugs (Stirling PDF, z. B. https://pdf.mentolder.de); leer = kein Eintrag. */
  pdfUrl?: string;
  /** Basis-URL der Live-Umfragen (Claper, z. B. https://abstimmen.mentolder.de); leer = kein Eintrag. */
  umfrageUrl?: string;
}

/**
 * Baut die Sektionsstruktur der Admin-Sidebar.
 *
 * Es erscheinen ausschließlich Routen, die im Produktions-Build existieren. Einträge auf
 * die SDLC-Oberflächen (Cockpit, Pipeline, App-Katalog, KI-Konfiguration, Prompts,
 * Systemtest, Repo Health) entfallen: sie liegen unter components/website/src/pages/sdlc/ und werden
 * bei BUILD_TARGET=prod aus dem Route-Manifest entfernt. Erreichbar sind sie über die
 * lokale SDLC-Console.
 */
export function buildNavSections({ inboxPending, brettUrl, funkUrl, pdfUrl, umfrageUrl }: NavOptions): NavSection[] {
  return [
    {
      items: [
        { href: '/admin', label: 'Dashboard', icon: 'dashboard' },
        { href: '/admin/inbox', label: 'Postfach', icon: 'inbox', badge: inboxPending },
      ],
    },
    {
      label: 'Geschäft',
      items: [
        // Klientenakte (Stufe 2): alle Klienten, auch ohne Benutzerkonto.
        // Die Kontoseiten unter /admin/clients bleiben erreichbar (Akte → „Konto öffnen“).
        { href: '/admin/klienten', label: 'Klienten', icon: 'users', matches: ['/admin/klienten', '/admin/clients'] },
        // Terminpflege (Gerald 09.11.2026): war bisher über kein Menü erreichbar.
        { href: '/admin/termine', label: 'Termine', icon: 'calendar', matches: ['/admin/termine', '/admin/kalender'] },
        {
          href: '/admin/coaching/sessions',
          label: 'Sessions',
          icon: 'clipboard',
          matches: ['/admin/coaching/sessions', '/admin/fragebogen'],
        },
        {
          href: '/admin/rechnungen',
          label: 'Fakturierung',
          icon: 'receipt',
          matches: ['/admin/rechnungen', '/admin/billing'],
        },
        // Rechnungswesen Stufe 3 (T3): Leistungen und Preise selbst pflegen.
        { href: '/admin/offene-posten', label: 'Offene Posten', icon: 'clock' },
        // K163 (Handtest 01.11.2026): Mahnungen prüfen und versenden.
        { href: '/admin/mahnungen', label: 'Mahnungen', icon: 'receipt' },
        // Nachtrag Stufe 4 (K85, 24.10.2026): zentrale Liste aller Angebote und Vorlagen.
        // Handtest 29.10.2026 (K137): „Angebotsvorschläge“ grenzt vom Leistungsangebot der Website ab.
        { href: '/admin/angebote', label: 'Angebotsvorschläge', icon: 'clipboard' },
        // Änderungsprotokoll (K97, 24.10.2026): wer hat wann was geändert.
        { href: '/admin/protokoll', label: 'Änderungsprotokoll', icon: 'book' },
        { href: '/admin/leistungen', label: 'Leistungen', icon: 'tag' },
      ],
    },
    {
      label: 'Inhalte',
      items: [
        {
          href: '/admin/inhalte',
          label: 'Content Hub',
          icon: 'layout',
          matches: [
            '/admin/inhalte',
            '/admin/startseite',
            '/admin/uebermich',
            // /admin/angebote sind die Angebotsvorschläge an Klienten (Geschäft), nicht das
            // Leistungsangebot der Website – sonst leuchtet hier „Content Hub“ (K138).
            '/admin/faq',
            '/admin/kontakt',
            '/admin/referenzen',
            '/admin/rechtliches',
            '/admin/dokumente',
          ],
        },
        {
          href: '/admin/wissen',
          label: 'Wissensbasis',
          icon: 'book',
          matches: [
            '/admin/wissen',
            '/admin/wissensquellen',
            '/admin/knowledge',
            '/admin/knowledge/drafts',
            '/admin/knowledge/templates',
          ],
        },
        { href: '/admin/content-db', label: 'Content-DB', icon: 'layout' },
      ],
    },
    {
      label: 'Werkzeuge',
      items: [
        { href: '/admin/assets', label: 'Assets', icon: 'palette' },
        { href: brettUrl, label: 'Systembrett', icon: 'brett', external: true },
        // A72 (22.11.2026): zwei getrennte Funktionen; Anmeldung über Pocket ID am Vorschalter von funk.
        { href: `${funkUrl}/guide/verwalten`, label: 'Audioguide', icon: 'headphones', external: true },
        { href: `${funkUrl}/senden`, label: 'Funk senden', icon: 'broadcast', external: true },
        // Werkzeuge Stufe 1 (02.12.2026): Anmeldung über Pocket ID am Vorschalter von pdf.
        ...(pdfUrl ? [{ href: pdfUrl, label: 'PDF-Werkzeug', icon: 'pdf', external: true }] : []),
        // Werkzeuge Stufe 2: Claper meldet sich selbst bei Pocket ID an (Gruppe werkzeuge).
        ...(umfrageUrl ? [{ href: `${umfrageUrl}/events`, label: 'Live-Umfrage', icon: 'umfrage', external: true }] : []),
      ],
    },
    {
      label: 'System',
      items: [
        {
          href: '/admin/einstellungen/benachrichtigungen',
          label: 'Einstellungen',
          icon: 'settings',
          matches: ['/admin/einstellungen/'],
        },
      ],
    },
  ];
}

/** Markiert einen Eintrag als aktiv: explizite `matches` schlagen den href-Präfix. */
export function isActive(path: string, href: string, matches?: string[]): boolean {
  if (matches) return matches.some((m) => path === m || path.startsWith(m));
  return path.startsWith(href);
}
