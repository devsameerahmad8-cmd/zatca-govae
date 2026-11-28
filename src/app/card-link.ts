import { CustomsCard } from './card.service';

/** Every saved card is opened by a key of this exact length inside the home-page URL. */
export const KEY_LENGTH = 272;

const STORE_KEY = 'zatca-card-links';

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
