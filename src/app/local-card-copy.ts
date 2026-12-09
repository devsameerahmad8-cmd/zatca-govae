import { CustomsCard } from './card.service';

/**
 * Staff-only editable copy of one saved entry, kept in THIS browser only
 * (localStorage, one key per card id: `zatca-local-card-<cardId>`).
 *
 * This copy exists ONLY for the staff Read / Edit data views in the to-do
 * list. It is deliberately NEVER read by the verification result page:
 * the public result always comes from the saved record itself (the
 * per-browser registry first, then the Firestore `cards` document), so
 * editing the copy here can never change what a QR scan shows — on this
 * device or any other. The copy is seeded from the displayed record the
 * first time staff open Read or Edit data, and only then.
 *
 * Same rule as the to-do ticks: staff workflow state stays in this
 * browser, never in Firestore.
 */
function key(cardId: string | null): string | null {
  if (!cardId) return null;
  return `zatca-local-card-${cardId}`;
}

/** The staff-edited copy for this card, or null if staff never edited it. */
export function readLocalCardCopy(cardId: string | null): CustomsCard | null {
  const k = key(cardId);
  if (!k) return null;
  try {
    const raw = localStorage.getItem(k);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as CustomsCard;
    }
  } catch {
    localStorage.removeItem(k);
  }
  return null;
}

/** Save the staff-edited copy in this browser only. Never touches Firestore. */
export function writeLocalCardCopy(cardId: string | null, card: CustomsCard): void {
  const k = key(cardId);
  if (!k) return;
  try {
    localStorage.setItem(k, JSON.stringify(card));
  } catch {
    // Storage full/blocked — the edit just won't persist; nothing else breaks.
  }
}

/** Throw the staff-edited copy away; Read shows the saved entry again. */
export function clearLocalCardCopy(cardId: string | null): void {
  const k = key(cardId);
  if (!k) return;
  try {
    localStorage.removeItem(k);
  } catch {
    // Nothing to do — the key is gone or unreadable either way.
  }
}
