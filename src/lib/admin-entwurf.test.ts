import { describe, it, expect } from 'vitest';
import { entwurfLaden, entwurfMerken, pruefsumme, type Speicher } from './admin-entwurf';

function speicher(start: Record<string, string> = {}): Speicher & { inhalt: Record<string, string> } {
  const inhalt = { ...start };
  return {
    inhalt,
    getItem: (k) => (k in inhalt ? inhalt[k] : null),
    setItem: (k, v) => { inhalt[k] = v; },
    removeItem: (k) => { delete inhalt[k]; },
  };
}

const ALT = JSON.stringify({ title: 'Digital Coach & Führungskräfte-Mentor' });
const NEU = JSON.stringify({ title: 'KI übernimmt die Routine.' });

describe('admin-entwurf (Vorfall 14.11.2026)', () => {
  it('verwirft einen Entwurf im alten Format (ohne Stand) und gibt den veröffentlichten Stand frei', () => {
    const s = speicher({ k: ALT });
    expect(entwurfLaden('k', NEU, s)).toBeNull();
    expect(s.inhalt.k).toBeUndefined();
  });

  it('verwirft einen Entwurf, der auf einem älteren veröffentlichten Stand beruht', () => {
    const s = speicher();
    entwurfMerken('k', ALT, JSON.stringify({ title: 'geändert' }), s);
    expect(entwurfLaden('k', NEU, s)).toBeNull();
    expect(s.inhalt.k).toBeUndefined();
  });

  it('stellt einen Entwurf wieder her, wenn der veröffentlichte Stand unverändert ist', () => {
    const s = speicher();
    entwurfMerken('k', NEU, JSON.stringify({ title: 'geändert' }), s);
    expect(entwurfLaden('k', NEU, s)).toEqual({ title: 'geändert' });
  });

  it('legt beim bloßen Öffnen (keine Änderung) keinen Entwurf an', () => {
    const s = speicher();
    entwurfMerken('k', NEU, NEU, s);
    expect(s.inhalt.k).toBeUndefined();
  });

  it('löscht den Entwurf, wenn die Änderung zurückgenommen wurde', () => {
    const s = speicher();
    entwurfMerken('k', NEU, JSON.stringify({ title: 'geändert' }), s);
    entwurfMerken('k', NEU, NEU, s);
    expect(s.inhalt.k).toBeUndefined();
  });

  it('verwirft kaputte Entwürfe', () => {
    const s = speicher({ k: '{kaputt' });
    expect(entwurfLaden('k', NEU, s)).toBeNull();
    expect(s.inhalt.k).toBeUndefined();
  });

  it('ohne Browser-Speicher passiert nichts', () => {
    expect(entwurfLaden('k', NEU, undefined)).toBeNull();
    expect(() => entwurfMerken('k', NEU, ALT, undefined)).not.toThrow();
  });

  it('Prüfsumme unterscheidet Stände', () => {
    expect(pruefsumme(ALT)).not.toBe(pruefsumme(NEU));
  });
});
