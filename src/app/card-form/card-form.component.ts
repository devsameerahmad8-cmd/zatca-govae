import { Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { take } from 'rxjs/operators';

import { CardService, CustomsCard } from '../card.service';
import { cardScanLink } from '../card-link';

interface FieldDef {
  name: keyof CustomsCard;
  label: string;
  type?: 'text' | 'textarea';
}

@Component({
  selector: 'app-card-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './card-form.component.html',
  styleUrl: './card-form.component.css'
})
export class CardFormComponent implements OnDestroy {
  private fb = inject(FormBuilder);
  private cardService = inject(CardService);
  private router = inject(Router);

  fields: FieldDef[] = [
    { name: 'cardTitle',         label: 'عنوان البطاقة' },
    { name: 'port',              label: 'المنفذ' },
    { name: 'cardNumber',        label: 'رقم البطاقة' },
    { name: 'date',              label: 'التاريخ' },
    { name: 'vehicleType',       label: 'نوع المركبة (الشكل)' },
    { name: 'status',            label: 'حالة المركبة' },
    { name: 'makeYear',          label: 'سنة الصنع' },
    { name: 'capacity',          label: 'حمولة' },
    { name: 'sourceCountry',     label: 'بلد الصنع' },
    { name: 'enginePower',       label: 'قوة المحرك' },
    { name: 'baseNumber',        label: 'رقم القاعدة' },
    { name: 'weight',            label: 'الوزن' },
    { name: 'engineNumber',      label: 'رقم المحرك' },
    { name: 'ownerName',         label: 'اسم المستورد / المالك' },
    { name: 'color',             label: 'اللون' },
    { name: 'declarationNumber', label: 'رقم البيان الجمركي' },
    { name: 'declarationDate',   label: 'تاريخه' },
    { name: 'nationality',       label: 'جنسية المالك' },
    { name: 'address',           label: 'محل اقامته' },
    { name: 'plateNumber',       label: 'لوحة مؤقتة' },
    { name: 'notes',             label: 'ملاحظات السيارة', type: 'textarea' },
    { name: 'customsFees',       label: 'الرسوم الجمركية' },
    { name: 'customsFeesText',   label: 'الرسوم الجمركية (كتابة)', type: 'textarea' },
    { name: 'trafficDirector',   label: 'مدير المرور' },
    { name: 'importerName',      label: 'اسم المستورد (للتوقيع)' },
    { name: 'copyNumber',        label: 'رقم النسخة' },
    { name: 'printDate',         label: 'تاريخ الطباعة' },
    { name: 'qrData',            label: 'بيانات رمز QR (رابط/نص)' }
  ];

  form = this.buildForm();
  toast: { message: string; kind: 'success' | 'error' } | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.cardService.card$.pipe(take(2)).subscribe(card => {
      if (card) {
        this.form.patchValue(card as unknown as Record<string, string>);
      }
    });
  }

  private buildForm() {
    const controls: Record<string, [string, unknown?]> = {};
    for (const f of this.fields) {
      controls[f.name] = ['', f.name === 'cardTitle' ? Validators.required : undefined];
    }
    return this.fb.group(controls);
  }

  private currentCard(): CustomsCard {
    return this.form.getRawValue() as unknown as CustomsCard;
  }

  ngOnDestroy(): void {
    this.clearToastTimer();
  }

  dismissToast(): void {
    this.toast = null;
    this.clearToastTimer();
  }

  private showToast(message: string, kind: 'success' | 'error'): void {
    this.toast = { message, kind };
    this.clearToastTimer();
    this.toastTimer = setTimeout(() => {
      this.toast = null;
      this.toastTimer = null;
    }, 4000);
  }

  private clearToastTimer(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  async save(): Promise<string | null> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.showToast('يرجى تعبئة الحقول المطلوبة قبل الحفظ.', 'error');
      return null;
    }

    const updating = this.cardService.hasLocalCopy();
    const card = this.currentCard();
    const link = await cardScanLink(card);
    card.qrData = link;
    this.form.patchValue({ qrData: link });

    try {
      this.cardService.persist(card);
    } catch {
      this.showToast('تعذر حفظ البيانات. حاول مرة أخرى.', 'error');
      return null;
    }

    this.showToast(
      updating ? 'تم تحديث البيانات بنجاح.' : 'تمت إضافة البيانات بنجاح.',
      'success'
    );

    const key = new URL(link).searchParams.get('id');
    const id = await this.cardService.publish(card, key);
    console.log('Saved link:', link);
    return id;
  }

  download(): void {
    this.cardService.download(this.currentCard());
  }

  reset(): void {
    if (!confirm('Reset to defaults from card-data.json? Local edits will be lost.')) {
      return;
    }
    this.cardService.reset();
    this.cardService.card$.pipe(take(2)).subscribe(card => {
      if (card) this.form.patchValue(card as unknown as Record<string, string>);
    });
  }

  async viewCard(): Promise<void> {
    const id = await this.save();

    if (id) {
      this.router.navigateByUrl(`/verification/${id}`);
    }
  }
}