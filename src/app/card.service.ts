import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { Firestore, collection, addDoc, doc, setDoc } from '@angular/fire/firestore';

export interface CustomsCard {
  port: string;
  cardTitle: string;
  cardNumber: string;
  date: string;
  vehicleType: string;
  status: string;
  makeYear: string;
  capacity: string;
  sourceCountry: string;
  enginePower: string;
  baseNumber: string;
  weight: string;
  engineNumber: string;
  ownerName: string;
  color: string;
  declarationNumber: string;
  declarationDate: string;
  nationality: string;
  address: string;
  plateNumber: string;
  notes: string;
  customsFees?: string;
  customsFeesText?: string;
  trafficDirector?: string;
  importerName?: string;
  copyNumber?: string;
  printDate?: string;
  qrData?: string;
}

const STORAGE_KEY = 'zatca-customs-card';

@Injectable({ providedIn: 'root' })
export class CardService {
  private http = inject(HttpClient);
  private firestore = inject(Firestore); 

  private cardSubject = new BehaviorSubject<CustomsCard | null>(null);
  readonly card$: Observable<CustomsCard | null> = this.cardSubject.asObservable();

  constructor() {
    this.load();
  }

  // =========================
  // LOAD DATA
  // =========================
  private load(): void {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      try {
        this.cardSubject.next(JSON.parse(stored));
        return;
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    this.http.get<CustomsCard>('assets/card-data.json')
      .pipe(catchError(() => of(null)))
      .subscribe(data => this.cardSubject.next(data));
  }

  // =========================
  // SAVE (LOCAL + FIREBASE)
  // =========================
  /** True after the form has been saved at least once in this browser. */
  hasLocalCopy(): boolean {
    return localStorage.getItem(STORAGE_KEY) !== null;
  }

  /** Write the card to this browser immediately, before any cloud request. */
  persist(card: CustomsCard): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(card));
    this.cardSubject.next(card);
  }

  async publish(card: CustomsCard, id?: string | null): Promise<string | null> {
    try {
      if (id) {
        await setDoc(doc(this.firestore, 'cards', id), card);
        return id;
      }

      const docRef = await addDoc(collection(this.firestore, 'cards'), card);
      return docRef.id;
    } catch (error) {
      console.error(' Firebase save error:', error);
      return null;
    }
  }

  async save(card: CustomsCard): Promise<string | null> {
    this.persist(card);
    return this.publish(card);
  }

  // =========================
  // RESET
  // =========================
  reset(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.load();
  }

  // =========================
  // DOWNLOAD JSON
  // =========================
  download(card: CustomsCard): void {
    const blob = new Blob(
      [JSON.stringify(card, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'card-data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
  }
}