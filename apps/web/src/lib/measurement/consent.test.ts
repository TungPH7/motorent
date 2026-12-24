import { EEA_UK_CH_REGIONS } from '@motorent/contracts/measurement';
import { describe, expect, it, vi } from 'vitest';
import {
  CONSENT_STORAGE_KEY,
  defaultConsentCommands,
  readConsent,
  updateConsentCommand,
  writeConsent,
} from './consent';

/** A minimal in-memory Storage. */
function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

const NOW = new Date('2026-12-24T10:00:00.000Z');

describe('defaultConsentCommands', () => {
  it('denies the four kinds in the EEA, UK and CH first, then grants them elsewhere', () => {
    const [denied, granted] = defaultConsentCommands();
    expect(denied).toEqual([
      'consent',
      'default',
      {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
        region: [...EEA_UK_CH_REGIONS],
        wait_for_update: 500,
      },
    ]);
    expect(denied?.[2].region).toHaveLength(32);
    expect(granted).toEqual([
      'consent',
      'default',
      {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
        analytics_storage: 'granted',
      },
    ]);
  });

  it('has exactly two commands', () => {
    expect(defaultConsentCommands()).toHaveLength(2);
  });
});

describe('updateConsentCommand', () => {
  it('sets all four kinds to the choice', () => {
    expect(updateConsentCommand('denied')).toEqual([
      'consent',
      'update',
      {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
      },
    ]);
    expect(updateConsentCommand('granted')[2].analytics_storage).toBe('granted');
  });
});

describe('consent storage', () => {
  it('writes the choice with its date and reads it back', () => {
    const storage = memoryStorage();
    expect(readConsent(storage)).toBeNull();
    writeConsent(storage, 'granted', NOW);
    expect(JSON.parse(storage.getItem(CONSENT_STORAGE_KEY) ?? '')).toEqual({
      choice: 'granted',
      date: NOW.toISOString(),
    });
    expect(readConsent(storage)).toBe('granted');
  });

  it('treats broken data as no choice', () => {
    for (const value of ['not json', '{"choice":"maybe"}', '"granted"', 'null', '{}']) {
      expect(readConsent(memoryStorage({ [CONSENT_STORAGE_KEY]: value }))).toBeNull();
    }
  });

  it('never throws when the storage is blocked', () => {
    const blocked = {
      getItem: vi.fn(() => {
        throw new DOMException('blocked', 'SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new DOMException('blocked', 'SecurityError');
      }),
    } as unknown as Storage;
    expect(readConsent(blocked)).toBeNull();
    expect(() => writeConsent(blocked, 'denied', NOW)).not.toThrow();
  });
});
