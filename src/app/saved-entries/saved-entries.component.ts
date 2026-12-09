import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { listSavedEntries, SavedEntry } from '../card-link';

/**
 * Saved entries — staff only (route is behind the login guard).
 *
 * Lists every card saved in THIS browser, newest first, so Sameer can
 * open a saved entry again after closing the form. Each row opens the
 * record page (verification view) for that card, where the card and its
 * to-do list are shown.
 *
 * The list comes from the browser's own index (`zatca-saved-entries` in
 * localStorage), not from Firestore — entries saved on another device or
 * browser do not appear here. The card data itself is still the public
 * Firestore record, opened by its link token.
 */
@Component({
  selector: 'app-saved-entries',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './saved-entries.component.html',
  styleUrl: './saved-entries.component.css'
})
export class SavedEntriesComponent {
  entries: SavedEntry[] = listSavedEntries();
}
