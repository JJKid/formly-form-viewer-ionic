import type { FormlyFieldConfig } from '@ngx-formly/core';
import { getFormlyUiDictionary } from '../../i18n/formly-ui.i18n';

interface StepperInvalidLeafIssue {
  label: string;
  type: 'missing' | 'invalid';
  message?: string;
}

interface MultipleInputRowDescriptor {
  code: string;
  label: string;
}

export function isStepValid(step: FormlyFieldConfig | null): boolean {
  if (!step) {
    return false;
  }

  if (step.hide) {
    return true;
  }

  if (Array.isArray(step.fieldGroup) && step.fieldGroup.length > 0) {
    const childrenValid = step.fieldGroup.every((field) => isStepValid(field));
    // Unkeyed wrappers (step/group containers) can hold parent/root controls.
    // Those controls may include hidden or future-step required fields, which should
    // not block the current step navigation.
    if (!step.key) {
      return childrenValid;
    }
    const ownControlValid = !step.formControl || step.formControl.disabled || step.formControl.valid;
    return ownControlValid && childrenValid;
  }

  const ownControlValid = !step.formControl || step.formControl.disabled || step.formControl.valid;
  return ownControlValid;
}

export function markCurrentStepTouched(step: FormlyFieldConfig | null): void {
  if (!step) {
    return;
  }

  if (step.formControl) {
    step.formControl.markAsTouched();
  }

  if (Array.isArray(step.fieldGroup)) {
    step.fieldGroup.forEach((child) => markCurrentStepTouched(child));
  }
}

export function hasVisibleContent(field: FormlyFieldConfig | null | undefined): boolean {
  if (!field || field.hide) {
    return false;
  }

  if (Array.isArray(field.fieldGroup) && field.fieldGroup.length > 0) {
    return field.fieldGroup.some((child) => hasVisibleContent(child));
  }

  return true;
}

export function collectInvalidLeafIssues(field: FormlyFieldConfig | null | undefined, locale?: string, language?: string): StepperInvalidLeafIssue[] {
  if (!field || field.hide) {
    return [];
  }

  if (Array.isArray(field.fieldGroup) && field.fieldGroup.length > 0) {
    return field.fieldGroup.reduce<StepperInvalidLeafIssue[]>((acc, child: FormlyFieldConfig) => {
      acc.push(...collectInvalidLeafIssues(child, locale, language));
      return acc;
    }, []);
  }

  if (!field.formControl || field.formControl.disabled || field.formControl.valid) {
    return [];
  }

  const label = `${field?.props?.label ?? field?.key ?? ''}`.trim();
  if (`${field?.type ?? ''}` === 'multiple-input') {
    const value = (field.formControl.value ?? {}) as Record<string, unknown>;
    const normalizedValue = Object.keys(value).reduce<Record<string, unknown>>((acc, rawKey) => {
      const normalizedKey = `${rawKey ?? ''}`.trim();
      if (!normalizedKey) {
        return acc;
      }
      acc[normalizedKey] = value[rawKey];
      return acc;
    }, {});
    const rows: unknown[] = field.props && Array.isArray(field.props['subquestions'])
      ? field.props['subquestions']
      : [];
    const rootModel = field?.model && typeof field.model === 'object'
      ? (field.model as Record<string, unknown>)
      : {};
    const fieldKey = `${field?.key ?? ''}`.trim();
    const missingRows = rows
      .map((row): MultipleInputRowDescriptor => {
        const rowRecord = row && typeof row === 'object'
          ? row as Record<string, unknown>
          : {};
        const code = `${rowRecord['code'] ?? ''}`.trim();
        return {
          code,
          label: `${rowRecord['label'] ?? code}`.trim(),
        };
      })
      .filter((row) => {
        if (!row.code) {
          return false;
        }
        const flatKey = fieldKey ? `${fieldKey}_${row.code}` : '';
        const flatValue = flatKey ? rootModel?.[flatKey] : undefined;
        return `${flatValue ?? normalizedValue?.[row.code] ?? ''}`.trim() === '';
      })
      .map((row) => row.label || row.code);

    if (missingRows.length) {
      const fieldLabel = label || `${field?.key ?? ''}`.trim() || 'multiple-input';
      return missingRows.map((rowLabel: string) => ({
        label: `${fieldLabel}: ${rowLabel}`,
        type: 'missing',
      }));
    }
  }

  const errors = field.formControl.errors ?? {};
  const errorKeys = Object.keys(errors);
  const firstErrorKey = errorKeys[0] ?? '';
  const firstErrorValue = firstErrorKey ? errors[firstErrorKey] : undefined;
  const message = resolveErrorMessage(field, firstErrorKey, firstErrorValue, locale, language);
  const issueType: 'missing' | 'invalid' = isMissingErrorKey(firstErrorKey) ? 'missing' : 'invalid';

  if (!label) {
    return [{
      label: `${field?.key ?? 'field'}`,
      type: issueType,
      message,
    }];
  }
  return [{
    label,
    type: issueType,
    message,
  }];
}

function isMissingErrorKey(errorKey: string): boolean {
  return errorKey === 'required' || errorKey === 'completeAll' || errorKey === 'minAnswers';
}

function resolveErrorMessage(field: FormlyFieldConfig, errorKey: string, errorValue: unknown, locale?: string, language?: string): string {
  const dictionary = getFormlyUiDictionary(locale, language);
  if (!errorKey) {
    return '';
  }

  const validators = field.validators as Record<string, unknown> | undefined;
  const validator = validators?.[errorKey];
  const validatorMessage = validator && typeof validator === 'object'
    ? (validator as Record<string, unknown>)['message']
    : undefined;
  if (typeof validatorMessage === 'function') {
    try {
      return `${validatorMessage(errorValue, field)}`.trim();
    } catch {
      return '';
    }
  }
  if (typeof validatorMessage === 'string' && validatorMessage.trim()) {
    return validatorMessage.trim();
  }

  const error = asRecord(errorValue);
  if (errorKey === 'required') return dictionary.validation.required;
  if (errorKey === 'minLength' || errorKey === 'minlength') return dictionary.validation.minLength(Number(error['requiredLength'] ?? 0));
  if (errorKey === 'maxLength' || errorKey === 'maxlength') return dictionary.validation.maxLength(Number(error['requiredLength'] ?? 0));
  if (errorKey === 'min') return dictionary.validation.min(Number(error['min'] ?? field.props?.min ?? 0));
  if (errorKey === 'max') return dictionary.validation.max(Number(error['max'] ?? field.props?.max ?? 0));
  if (errorKey === 'minSelections') return dictionary.validation.minSelections(Number(field.props?.['minSelections'] ?? 0));
  if (errorKey === 'maxSelections') return dictionary.validation.maxSelections(Number(field.props?.['maxSelections'] ?? 0));
  if (errorKey === 'email') return dictionary.validation.email;
  if (errorKey === 'pattern') return dictionary.validation.pattern;
  return '';
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? value as Record<string, unknown>
    : {};
}
