import { buildFormlyMatrixValidators, buildFormlySelectionValidators, buildFormlyScalarValidators, removeHiddenMatrixResponses, isFormlyTimerNavigationBlocked } from 'formly-form-parser';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewEncapsulation } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { FormlyFieldConfig, FormlyFormOptions, FormlyModule } from '@ngx-formly/core';
import { getFormlyViewerUiMessages } from '../i18n/formly-viewer-ui-messages';

@Component({
  selector: 'formly-form-viewer',
  standalone: true,
  templateUrl: './formly-form-viewer.component.html',
  styleUrls: ['./formly-form-viewer.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, IonicModule, FormlyModule],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlyViewerComponent implements OnChanges {
  @Input() form: FormGroup = new FormGroup({});
  @Input() fields: FormlyFieldConfig[] = [];
  @Input() model: Record<string, unknown> = {};
  @Input() options: FormlyFormOptions = {};
  @Input() previewTitle = '';
  @Input() customFieldClass?: string;
  @Input() showSubmitButton = true;
  @Input() submitting = false;
  @Input() defaultLocale = 'en';
  @Input() submitButtonLabel?: string;
  @Input() locale?: string;
  @Output() submitForm = new EventEmitter<Record<string, unknown>>();

  hasStepperLayout = false;
  effectiveFields: FormlyFieldConfig[] = [];

  private readonly plainRendererTypes = new Set(['repeat', 'stepper']);
  private readonly viewerWrappedTypes = new Set([
    'input',
    'number',
    'integer',
    'textarea',
    'select',
    'radio',
    'checkbox',
    'multicheckbox',
    'toggle',
    'slider',
    'datetime',
    'matrix',
    'ranking',
    'nOptionRadio',
    'gender',
    'selectInline',
    'checkboxWithText',
    'multiple-input',
  ]);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fields'] || changes['locale'] || changes['defaultLocale']) {
      this.effectiveFields = this.sanitizeFieldsForRuntime(this.withLocaleAndWrappers(this.fields, this.resolvedLocale));
      this.hasStepperLayout = this.detectStepper(this.effectiveFields);
    }
  }

  onSubmit(): void {
    if (this.submitting || this.timerBlocksSubmit) return;
    this.form.markAllAsTouched();
    if (!this.form.valid) {
      return;
    }
    this.submitForm.emit(removeHiddenMatrixResponses(this.model, this.effectiveFields));
  }

  get timerBlocksSubmit(): boolean {
    return this.effectiveFields.some(field => isFormlyTimerNavigationBlocked(field, 'next'));
  }

  get resolvedLocale(): string {
    const normalized = `${this.locale ?? this.defaultLocale ?? 'en'}`.trim();
    return normalized || 'en';
  }

  get submitLabel(): string {
    return this.submitButtonLabel ?? getFormlyViewerUiMessages(this.resolvedLocale).submitLabel;
  }

  private detectStepper(fields: FormlyFieldConfig[] | null | undefined): boolean {
    if (!Array.isArray(fields)) {
      return false;
    }

    return fields.some((field) => {
      if (field?.type === 'stepper') {
        return true;
      }
      if (Array.isArray(field?.fieldGroup)) {
        return this.detectStepper(field.fieldGroup);
      }
      return false;
    });
  }

  private withLocaleAndWrappers(fields: FormlyFieldConfig[] | null | undefined, locale: string): FormlyFieldConfig[] {
    if (!Array.isArray(fields)) {
      return [];
    }

    return fields.map((field) => this.cloneField(field, locale));
  }

  private cloneField(field: FormlyFieldConfig, locale: string): FormlyFieldConfig {
    const typeName = this.normalizeTypeName(typeof field.type === 'string' ? field.type : '');
    const props = {
      ...(field.props ?? {}),
      locale: (field.props as Record<string, unknown> | undefined)?.['locale'] ?? locale,
      type: this.resolveNativeInputType(typeName, field),
    };

    const cloned: FormlyFieldConfig = {
      ...field,
      type: typeName || field.type,
      wrappers: this.resolveEffectiveWrappers(typeName, field.wrappers, !!field.props?.['questionTimer']),
      props,
    };

    if (Array.isArray(field.fieldGroup)) {
      cloned.fieldGroup = this.withLocaleAndWrappers(field.fieldGroup, locale);
    }

    if (field.fieldArray && typeof field.fieldArray === 'object') {
      cloned.fieldArray = this.cloneField(field.fieldArray as FormlyFieldConfig, locale);
    }

    return cloned;
  }

  private normalizeTypeName(typeName: string): string {
    if (!typeName) {
      return typeName;
    }

    const aliasMap: Record<string, string> = {
      range: 'slider',
      datepicker: 'datetime',
    };

    return aliasMap[typeName] ?? typeName;
  }

  private resolveNativeInputType(typeName: string, field: FormlyFieldConfig): string | undefined {
    if (typeName !== 'input') {
      return (field.props as Record<string, unknown> | undefined)?.['type'] as string | undefined;
    }

    const explicitType = `${(field.props as Record<string, unknown> | undefined)?.['type'] ?? ''}`.trim();
    if (explicitType) {
      return explicitType;
    }

    const subtype = `${(field.props as Record<string, unknown> | undefined)?.['subtype'] ?? ''}`.trim();
    return subtype || undefined;
  }

  private resolveEffectiveWrappers(typeName: string, wrappers: FormlyFieldConfig['wrappers'], timed: boolean): FormlyFieldConfig['wrappers'] {
    const regular = this.resolveRendererWrappers(typeName, wrappers?.filter(wrapper => wrapper !== 'question-timer'));
    return timed ? ['question-timer', ...(regular ?? [])] : regular;
  }

  private resolveRendererWrappers(typeName: string, wrappers: FormlyFieldConfig['wrappers']): FormlyFieldConfig['wrappers'] {
    if (this.plainRendererTypes.has(typeName)) {
      return [];
    }

    const normalized = Array.isArray(wrappers)
      ? wrappers.map((wrapper) => (wrapper === 'form-field' || wrapper === 'viewer-form-field') ? 'panel' : wrapper)
      : wrappers;

    if (Array.isArray(normalized) && normalized.length > 0) {
      return [...new Set(normalized)];
    }

    if (this.viewerWrappedTypes.has(typeName)) {
      return ['panel'];
    }

    return normalized;
  }

  private sanitizeFieldsForRuntime(fields: FormlyFieldConfig[] | null | undefined): FormlyFieldConfig[] {
    if (!Array.isArray(fields)) {
      return [];
    }

    return fields
      .filter((field): field is FormlyFieldConfig => !!field && typeof field === 'object')
      .map((field) => this.sanitizeFieldForRuntime(field));
  }

  private sanitizeFieldForRuntime(field: FormlyFieldConfig): FormlyFieldConfig {
    const sanitized: FormlyFieldConfig = {
      ...field,
      validators: {
        ...this.sanitizeValidatorContainer(field.validators),
        ...buildFormlySelectionValidators(field.props),
        ...buildFormlyMatrixValidators(field.props),
        ...buildFormlyScalarValidators(field.props),
      },
      asyncValidators: this.sanitizeValidatorContainer(field.asyncValidators),
    };

    if (Array.isArray(field.fieldGroup)) {
      sanitized.fieldGroup = this.sanitizeFieldsForRuntime(field.fieldGroup);
    }

    if (field.fieldArray && typeof field.fieldArray === 'object') {
      sanitized.fieldArray = this.sanitizeFieldForRuntime(field.fieldArray as FormlyFieldConfig);
    }

    return sanitized;
  }

  private sanitizeValidatorContainer(container: unknown): Record<string, unknown> | undefined {
    if (!container || typeof container !== 'object' || Array.isArray(container)) {
      return undefined;
    }

    const sanitized: Record<string, unknown> = { ...(container as Record<string, unknown>) };
    const validation = sanitized['validation'];
    if (Array.isArray(validation)) {
      const filtered = validation.filter((entry) => this.isUsableValidatorEntry(entry));
      if (filtered.length > 0) {
        sanitized['validation'] = filtered;
      } else {
        delete sanitized['validation'];
      }
    } else if (validation !== undefined && !this.isUsableValidatorEntry(validation)) {
      delete sanitized['validation'];
    }

    Object.keys(sanitized).forEach((key) => {
      if (key === 'validation') {
        return;
      }
      if (!this.isUsableValidatorEntry(sanitized[key])) {
        delete sanitized[key];
      }
    });

    return Object.keys(sanitized).length > 0 ? sanitized : undefined;
  }

  private isUsableValidatorEntry(entry: unknown): boolean {
    if (typeof entry === 'function') {
      return true;
    }
    if (typeof entry === 'string') {
      return entry.trim().length > 0;
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return false;
    }

    const validator = entry as Record<string, unknown>;
    const hasName = typeof validator['name'] === 'string' && validator['name'].trim().length > 0;
    const expression = validator['expression'];
    const validation = validator['validation'];
    const hasExpression = typeof expression === 'function' || typeof expression === 'string';
    const hasValidation = typeof validation === 'function' || typeof validation === 'string';
    return hasName || hasExpression || hasValidation;
  }
}
