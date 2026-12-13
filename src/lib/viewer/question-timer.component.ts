import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DoCheck, OnDestroy, inject } from '@angular/core';
import { FieldWrapper, FormlyFieldConfig } from '@ngx-formly/core';
import { getFormlyQuestionTimerMessages, isFormlyTimerFieldVisible, startFormlyQuestionTimer } from 'formly-form-parser';
import type { SurveyQuestionTimer } from 'survey-structure';

/** Ionic presentation only. Timing, visibility and navigation policy live in the parser. */
@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'ffv-ionic-timer',
  styles: [`
    aside { padding: .6rem 1rem; border-inline-start: 3px solid var(--ion-color-primary);
      background: rgba(var(--ion-color-primary-rgb), .09); border-radius: .6rem; margin-block: .5rem; }
    [role=timer] { font-variant-numeric: tabular-nums; font-weight: 600; }
  `],
  template: `
    <aside *ngIf="clock || notice || warnings.length">
      <div role="timer" *ngIf="clock">{{clock}}</div>
      <div role="status" *ngFor="let warning of warnings">{{warning}}</div>
      <div role="status" *ngIf="notice">{{notice}}</div>
    </aside>
    <div [attr.inert]="locked ? '' : null"><ng-container #fieldComponent></ng-container></div>
  `,
})
export class IonicQuestionTimerComponent extends FieldWrapper implements DoCheck, OnDestroy {
  private readonly cd = inject(ChangeDetectorRef);
  private mounted?: FormlyFieldConfig;
  private dispose?: () => void;
  clock = '';
  notice = '';
  warnings: string[] = [];
  locked = false;

  ngDoCheck(): void {
    const field = this.field && isFormlyTimerFieldVisible(this.field) ? this.field : undefined;
    if (field === this.mounted) return;
    this.dispose?.();
    this.mounted = field;
    this.clock = this.notice = '';
    this.warnings = [];
    this.locked = false;
    const timer = field?.props?.['questionTimer'] as SurveyQuestionTimer | undefined;
    if (!timer || !field) return;
    this.dispose = startFormlyQuestionTimer(field, timer, state => {
      const text = getFormlyQuestionTimerMessages(timer, state, String(this.props['locale'] ?? 'en'));
      this.clock = state.expired ? '' : text.countdown;
      this.notice = state.showExpiryMessage ? text.expiry : '';
      this.warnings = text.warnings;
      this.locked = state.lockAnswer;
      this.cd.markForCheck();
    });
  }

  ngOnDestroy(): void { this.dispose?.(); }
}
