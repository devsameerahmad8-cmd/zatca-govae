import { CustomsCard } from './card.service';

/** Every saved card is opened by a key of this exact length inside the home-page URL. */
export const KEY_LENGTH = 272;

const STORE_KEY = 'zatca-card-links';

/** Staff-only index of saved entries, kept in this browser only (localStorage).
 * One short row per saved card, newest first — used by the "Saved entries"
 * page so Sameer can find a saved entry again after closing the form.
 * It is NOT written to Firestore: the `cards` documents are the public
 * verification records, and this index is staff workflow state. Entries
 * saved on another device/browser do not appear here. */
const SAVED_ENTRIES_KEY = 'zatca-saved-entries';

export interface SavedEntry {
  token: string;
  cardTitle: string;
  cardNumber: string;
  date: string;
  vehicleType: string;
  savedAt: number;
}

/** All saved entries in this browser, newest first. */
export function listSavedEntries(): SavedEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_ENTRIES_KEY) || '[]') as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is SavedEntry => !!e && typeof e.token === 'string'
    );
  } catch {
    localStorage.removeItem(SAVED_ENTRIES_KEY);
    return [];
  }
}

function recordSavedEntry(card: CustomsCard, token: string): void {
  try {
    const entries = listSavedEntries().filter(e => e.token !== token);
    entries.unshift({
      token,
      cardTitle: card.cardTitle || '',
      cardNumber: card.cardNumber || '',
      date: card.date || '',
      vehicleType: card.vehicleType || '',
      savedAt: Date.now()
    });
    // Keep the list bounded — the newest 100 entries are plenty.
    localStorage.setItem(SAVED_ENTRIES_KEY, JSON.stringify(entries.slice(0, 100)));
  } catch {
    // Index write failed — the card itself is still saved; the list just
    // won't show this entry on this browser.
  }
}

/**
 * After staff edit the device-only copy of an entry (to-do list, Edit
 * data), refresh that row's shown fields in the Saved entries list so the
 * list matches the edited copy. This browser only — it changes no saved
 * record, no QR link and no public verification result.
 */
export function refreshSavedEntryMeta(token: string, card: CustomsCard): void {
  try {
    const entries = listSavedEntries().map(e =>
      e.token === token
        ? {
            ...e,
            cardTitle: card.cardTitle || '',
            cardNumber: card.cardNumber || '',
            date: card.date || '',
            vehicleType: card.vehicleType || ''
          }
        : e
    );
    localStorage.setItem(SAVED_ENTRIES_KEY, JSON.stringify(entries));
  } catch {
    // Index write failed — the entry itself is unaffected.
  }
}

/** Fields that identify a card. `qrData` is the link itself, so it is not part of the id. */
const CARD_FIELDS: (keyof CustomsCard)[] = [
  'cardTitle',
  'port',
  'cardNumber',
  'date',
  'vehicleType',
  'status',
  'makeYear',
  'capacity',
  'sourceCountry',
  'enginePower',
  'baseNumber',
  'weight',
  'engineNumber',
  'ownerName',
  'color',
  'declarationNumber',
  'declarationDate',
  'nationality',
  'address',
  'plateNumber',
  'notes',
  'customsFees',
  'customsFeesText',
  'trafficDirector',
  'importerName',
  'copyNumber',
  'printDate'
];

/**
 * Link for this card on the public home page. The key is always 272 characters.
 * The same data always produces the same key; any change produces a different one.
 * The host comes from the page that builds the QR, so a deployed site keeps working.
 */
export async function cardScanLink(card: CustomsCard): Promise<string> {
  const token = await uniqueToken(card);
  // Use the app's <base href> so the link works wherever the app is hosted:
  // "/eservices/" on GitHub Pages, "/" on Vercel/Netlify at the root.
  // Previously this used location.origin + "/?id=" only, which 404s on Pages.
  const base = document.querySelector('base')?.getAttribute('href') || '/';
  const basePath = base.endsWith('/') ? base : `${base}/`;
  const link = `${location.origin}${basePath}?id=${token}`;
  const stored: CustomsCard = { ...card, qrData: link };
  const registry = readRegistry();
  registry[token] = stored;
  localStorage.setItem(STORE_KEY, JSON.stringify(registry));
  recordSavedEntry(card, token);
  return link;
}

/** Card previously saved for this link token, or null. */
export function cardFromToken(token: string): CustomsCard | null {
  if (!token) {
    return null;
  }
  return readRegistry()[token] ?? null;
}

async function uniqueToken(card: CustomsCard): Promise<string> {
  const canonical = JSON.stringify(CARD_FIELDS.map(key => card[key] ?? ''));
  const digest = await sha256Hex(canonical);
  let token = '';
  while (token.length < KEY_LENGTH) {
    token += digest;
  }
  return token.slice(0, KEY_LENGTH);
}

async function sha256Hex(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function readRegistry(): Record<string, CustomsCard> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, CustomsCard>;
    }
  } catch {
    localStorage.removeItem(STORE_KEY);
  }
  return {};
}
