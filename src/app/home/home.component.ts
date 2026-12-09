import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { AuthService } from '../auth.service';
import { VerificationCardComponent } from '../verification-card/verification-card.component';

/**
 * Default (landing) page.
 *
 * Layout idea taken from the official ZATCA homepage — a full-width green
 * hero with the main action, then service cards below, then a numbers
 * band — but this is our own page, not a copy: own headline, own wording,
 * no ZATCA logo, no ZATCA service names or figures. The red Demo/Test
 * notice was removed from this page on 2026-12-09 at Sameer's request
 * (it stays on the login page only).
 *
 * Behaviour:
 *   - With a card id (?id=... from a scanned QR code) the page shows the
 *     verification result instead of the hero, exactly as before.
 *   - Without an id it shows the hero + service cards. The page is public:
 *     anyone can verify a card without logging in.
 *   - The staff functions (new card, download/print) are only usable when
 *     logged in. When logged out their cards are shown disabled and do NOT
 *     link anywhere — in particular they never lead to the login page.
 *     Login is only reachable by opening /login directly.
 *   - HERO CAROUSEL: the hero rotates through HERO_SLIDES every 3 seconds
 *     (HERO_ROTATE_MS). The colour NEVER changes — every slide uses the
 *     same green hero background; only the picture, headline and text
 *     change. To change a hero picture or text, edit ONLY the HERO_SLIDES
 *     list below: one entry per slide, with `picture` (a built-in drawing
 *     'qr' | 'card' | 'print', or a path to your own image, e.g.
 *     'assets/hero-verify.jpg'), `title`, `sub` and `cta`.
 */
export interface HeroSlide {
  /** Built-in drawing ('qr' | 'card' | 'print') or a path to your own image. */
  picture: string;
  title: string;
  sub: string;
  /** What the slide's button does: 'verify' (focus verify box), 'new' (/form), 'download' (/download). */
  cta: 'verify' | 'new' | 'download';
  ctaLabel: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, VerificationCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  // ── HERO SLIDES — change a hero picture or text HERE, in this one list. ──
  // picture: 'qr' | 'card' | 'print' = built-in hand-drawn picture,
  //          or your own image, e.g. 'assets/hero-verify.jpg'.
  // Colour is fixed (same green on every slide) — there is no colour field.
  readonly HERO_SLIDES: HeroSlide[] = [
    {
      picture: 'qr',
      title: 'تحقّق من البطاقة الجمركية خلال ثوانٍ',
      sub: 'الصق رابط التحقق أو أدخل رقم البطاقة لعرض بياناتها — بدون تسجيل دخول.',
      cta: 'verify',
      ctaLabel: 'تحقق الآن'
    },
    {
      picture: 'card',
      title: 'أدخل بطاقة جمركية جديدة',
      sub: 'أدخل بيانات البطاقة واحفظها ليتم إنشاء رابط التحقق ورمز QR الخاص بها.',
      cta: 'new',
      ctaLabel: 'إدخال بطاقة'
    },
    {
      picture: 'print',
      title: 'نزّل واطبع البطاقة',
      sub: 'اطبع نسخة من البطاقة بصيغة PDF بنفس تصميم البطاقة الأصلية.',
      cta: 'download',
      ctaLabel: 'تنزيل وطباعة'
    }
  ];

  /** Hero rotates every 3 seconds. */
  readonly HERO_ROTATE_MS = 3000;

  currentSlide = 0;
  private heroTimer: ReturnType<typeof setInterval> | undefined;
  private heroPaused = false;

  ngOnInit(): void {
    this.startHeroRotation();
  }

  ngOnDestroy(): void {
    this.stopHeroRotation();
  }

  /** Go to one slide (dots) and restart the 3-second timer. */
  goToSlide(index: number): void {
    this.currentSlide = index;
    this.startHeroRotation();
  }

  /** Pause auto-rotation while the mouse is over the hero. */
  pauseHero(): void {
    this.heroPaused = true;
    this.stopHeroRotation();
  }

  /** Resume auto-rotation when the mouse leaves the hero. */
  resumeHero(): void {
    this.heroPaused = false;
    this.startHeroRotation();
  }

  private startHeroRotation(): void {
    this.stopHeroRotation();
    if (this.heroPaused || this.HERO_SLIDES.length < 2) return;
    this.heroTimer = setInterval(() => {
      this.currentSlide = (this.currentSlide + 1) % this.HERO_SLIDES.length;
    }, this.HERO_ROTATE_MS);
  }

  private stopHeroRotation(): void {
    if (this.heroTimer !== undefined) {
      clearInterval(this.heroTimer);
      this.heroTimer = undefined;
    }
  }

  /** True when the URL carries a card id (scanned QR / shared link). */
  readonly hasCardId =
    (this.route.snapshot.queryParamMap.get('id') ?? '').trim().length > 0;

  /** Staff-only actions are usable only after signing in via the direct link. */
  get isLoggedIn(): boolean {
    return this.auth.isLoggedIn;
  }

  verifyInput = '';
  verifyError = false;

  @ViewChild('verifyInputEl') verifyInputEl?: ElementRef<HTMLInputElement>;

  /** Focus the hero verify box (used by the "verify a card" service card). */
  focusVerify(): void {
    this.goToSlide(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.verifyInputEl?.nativeElement.focus();
  }

  /** Scroll down to the service cards (the hero "learn more" button). */
  scrollToServices(): void {
    document.getElementById('home-services')?.scrollIntoView({ behavior: 'smooth' });
  }

  /** Go to the verification page for the pasted link or card id. */
  verify(): void {
    const raw = this.verifyInput.trim();
    if (!raw) {
      this.verifyError = true;
      return;
    }
    this.verifyError = false;

    // Accept a full verification link (/verification/<id>, /v/<id>,
    // /?id=<id>) or a bare card id.
    let id = raw;
    try {
      if (/^https?:\/\//i.test(raw)) {
        const url = new URL(raw);
        id = url.searchParams.get('id') ?? id;
        if (id === raw) {
          const m = url.pathname.match(/\/(?:verification|v)\/([^/]+)/);
          if (m) id = decodeURIComponent(m[1]);
        }
      } else {
        const m = raw.match(/(?:[?&]id=|\/(?:verification|v)\/)([^&/]+)/);
        if (m) id = decodeURIComponent(m[1]);
      }
    } catch {
      // Not a parseable URL — treat the whole input as the card id.
    }

    void this.router.navigate(['/verification', encodeURIComponent(id)]);
  }
}
