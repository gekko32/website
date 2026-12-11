// Browser-Entwürfe der Admin-Inhaltsformulare.
//
// Vorfall 14.11.2026: Die Formulare schrieben schon beim Öffnen einen Entwurf in den
// localStorage und luden ihn beim nächsten Öffnen ungeprüft anstelle des veröffentlichten
// Stands. Ein Entwurf vom alten Auftritt (vor 06.11.) überlebte so, weil jedes Speichern
// bis 14.11. mit 422 scheiterte, und wurde nach der Reparatur veröffentlicht
// (Startseite und „Über mich“ zurück auf alte Texte).
//
// Jetzt gilt:
// - Ein Entwurf merkt sich, auf welchem veröffentlichten Stand er beruht (Prüfsumme).
// - Wiederhergestellt wird er nur, wenn dieser Stand noch der aktuelle ist.
// - Gespeichert wird er nur, wenn wirklich etwas geändert wurde.
// - Entwürfe im alten Format (ohne Stand) werden verworfen.

const VERSION = 1;

export interface Speicher {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function browserSpeicher(): Speicher | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Kurze Prüfsumme (djb2) über den JSON-Text des veröffentlichten Stands. */
export function pruefsumme(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${text.length}:${h >>> 0}`;
}

/**
 * Lädt einen Entwurf, wenn er auf `basisJson` (dem gerade veröffentlichten Stand) beruht.
 * Passt er nicht oder hat er das alte Format, wird er gelöscht und `null` zurückgegeben.
 */
export function entwurfLaden<T>(key: string, basisJson: string, speicher: Speicher | undefined = browserSpeicher()): T | null {
  if (!speicher) return null;
  let roh: string | null = null;
  try {
    roh = speicher.getItem(key);
  } catch {
    return null;
  }
  if (!roh) return null;
  try {
    const e = JSON.parse(roh) as { v?: unknown; basis?: unknown; daten?: unknown };
    if (e && e.v === VERSION && e.basis === pruefsumme(basisJson) && e.daten !== undefined && e.daten !== null) {
      return e.daten as T;
    }
  } catch {
    /* kaputter Entwurf: unten verwerfen */
  }
  try {
    speicher.removeItem(key);
  } catch {
    /* egal */
  }
  return null;
}

/** Merkt den Entwurf nur, wenn er sich vom veröffentlichten Stand unterscheidet; sonst wird er gelöscht. */
export function entwurfMerken(key: string, basisJson: string, datenJson: string, speicher: Speicher | undefined = browserSpeicher()): void {
  if (!speicher) return;
  try {
    if (datenJson === basisJson) {
      speicher.removeItem(key);
      return;
    }
    speicher.setItem(key, JSON.stringify({ v: VERSION, basis: pruefsumme(basisJson), daten: JSON.parse(datenJson) }));
  } catch {
    /* Speicher voll oder privater Modus */
  }
}
