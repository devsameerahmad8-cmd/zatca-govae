import { Component, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';

import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { CardService, CustomsCard } from '../card.service';
import { AuthService } from '../auth.service';
import { cardFromToken } from '../card-link';
import { EntryTodoListComponent } from '../entry-todo-list/entry-todo-list.component';

@Component({
  selector: 'app-verification-card',
  standalone: true,
  imports: [CommonModule, RouterModule, EntryTodoListComponent],
  templateUrl: './verification-card.component.html',
  styleUrl: './verification-card.component.css'
})
export class VerificationCardComponent implements OnDestroy {

  private route = inject(ActivatedRoute);
  private firestore = inject(Firestore);
  private cardService = inject(CardService);
  private auth = inject(AuthService);
  private cardSub?: Subscription;

  card: CustomsCard | null = null;

  /** The id from the URL (route param or ?id= token) — the to-do list key. */
  cardId: string | null = null;

  /** Staff-only: the to-do list shows only when logged in (direct /login link). */
  get isLoggedIn(): boolean {
    return this.auth.isLoggedIn;
  }

  constructor() {
    this.loadCard();
  }

  async loadCard() {
    // Accept the id either as a route param (/verification/:id) or as a
    // query param on the home page (/?id=...) — the PDF QR code uses the
    // latter so scanning it lands on '/' directly with the card loaded.
    const id =
      this.route.snapshot.paramMap.get('id') ??
      this.route.snapshot.queryParamMap.get('id');
    this.cardId = id && id !== 'local' && id !== 'form' ? id : 'local';

    // A scanned key opens this same home page. Use that card only —
    // never the card currently saved in this browser.
    if (id && id !== 'local' && id !== 'form') {
      const saved = cardFromToken(id);
      if (saved) {
        this.card = saved;
        this.scrollToTodoIfRequested();
        return;
      }

      try {
        const snap = await getDoc(doc(this.firestore, 'cards', id));
        this.card = snap.exists() ? (snap.data() as CustomsCard) : null;
      } catch (error) {
        console.error(' Firebase load error:', error);
        this.card = null;
      }
      this.scrollToTodoIfRequested();
      return;
    }

    this.cardSub = this.cardService.card$.subscribe(card => {
      this.card = card;
      this.scrollToTodoIfRequested();
    });
  }

  /**
   * The "To-do list" button navigates here with fragment 'todo-list', and
   * the Saved entries "Edit" button with fragment 'edit-entry'. Once the
   * card (and the staff-only list below it) has rendered, scroll straight
   * to the list so Sameer sees it immediately. This only moves the staff
   * view — the verification result itself is untouched.
   */
  private scrollToTodoIfRequested(): void {
    const fragment = this.route.snapshot.fragment;
    if (fragment !== 'todo-list' && fragment !== 'read-entry' && fragment !== 'edit-entry') return;
    setTimeout(() => {
      document.getElementById('todo-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200);
  }

  ngOnDestroy(): void {
    this.cardSub?.unsubscribe();
  }
}