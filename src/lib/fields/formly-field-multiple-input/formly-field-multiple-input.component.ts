import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { resolveNumericSlider } from 'formly-form-parser';
import type { SurveyStructureRendering } from 'survey-structure';
import { Component, ChangeDetectorRef, DestroyRef, inject, OnInit } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';

interface MultipleInputRow {
  code: string;
  label: string;
  placeholder?: string;
}

interface MultipleInputProps extends FormlyFieldProps {
  label?: string;
  help?: string;
  subquestions?: MultipleInputRow[];
  numericSlider?: SurveyStructureRendering['numericSlider'];
  locale?: string;
  integer?: boolean;
}

@Component({
  standalone: false,
  selector: 'formly-field-multiple-input',
  templateUrl: './formly-field-multiple-input.component.html',
  styleUrls: ['./formly-field-multiple-input.component.scss'],
})
export class FormlyFieldMultipleInputComponent extends FieldType<FieldTypeConfig<MultipleInputProps>> implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  get slider() {
    return resolveNumericSlider(this.props.numericSlider, this.field, this.props.integer);
  }

  ngOnInit(): void {
    if (this.props.numericSlider?.references) {
      this.formControl.root.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.changeDetector.markForCheck());
    }
    if (!this.formControl.value || typeof this.formControl.value !== 'object' || Array.isArray(this.formControl.value)) {
      this.formControl.setValue({}, { emitEvent: false });
    }
    this.syncFromFlatModel();
  }

  get subquestions(): MultipleInputRow[] {
    return Array.isArray(this.props.subquestions) ? this.props.subquestions : [];
  }

  get clearSliderLabel(): string {
    return this.props.locale?.startsWith('es') ? 'Borrar valor' : 'Clear value';
  }

  trackByRow(index: number, row: MultipleInputRow): string {
    return `${row?.code ?? index}`;
  }

  getRowValue(code: string): string {
    const normalizedCode = `${code ?? ''}`.trim();
    const flatValue = this.resolveFlatValue(normalizedCode);
    if (`${flatValue ?? ''}`.trim() !== '') {
      return `${flatValue ?? ''}`;
    }
    const value = this.formControl.value?.[normalizedCode];
    return `${value ?? ''}`;
  }

  updateRowValue(code: string, value: string): void {
    const normalizedCode = `${code ?? ''}`.trim();
    if (!normalizedCode) {
      return;
    }
    const currentValue = this.formControl.value;
    const nextValue = currentValue && typeof currentValue === 'object' && !Array.isArray(currentValue)
      ? { ...currentValue }
      : {};
    nextValue[normalizedCode] = value;
    this.formControl.setValue(nextValue);
    this.setFlatValue(normalizedCode, value);
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  onRowInput(code: string, event: Event): void {
    const value = this.extractInputValue(event);
    this.updateRowValue(code, value);
  }

  private extractInputValue(event: Event): string {
    const customEvent = event as CustomEvent<{ value?: string | null }>;
    const detailValue = customEvent?.detail?.value;
    if (detailValue !== null && detailValue !== undefined) {
      return String(detailValue);
    }
    const targetValue = (event?.target as HTMLInputElement | null)?.value;
    if (targetValue !== null && targetValue !== undefined) {
      return String(targetValue);
    }
    return '';
  }

  toText(value: unknown): string {
    return String(value ?? '');
  }

  private syncFromFlatModel(): void {
    const nextValue = this.formControl.value && typeof this.formControl.value === 'object' && !Array.isArray(this.formControl.value)
      ? { ...(this.formControl.value as Record<string, unknown>) }
      : {};

    this.subquestions.forEach((row) => {
      const code = `${row?.code ?? ''}`.trim();
      if (!code) {
        return;
      }
      const flatValue = this.resolveFlatValue(code);
      if (`${flatValue ?? ''}`.trim() !== '') {
        nextValue[code] = `${flatValue ?? ''}`;
        return;
      }
      const nestedValue = nextValue[code];
      if (nestedValue !== undefined && nestedValue !== null) {
        this.setFlatValue(code, `${nestedValue}`);
      } else {
        this.setFlatValue(code, '');
      }
    });

    this.formControl.setValue(nextValue, { emitEvent: false });
  }

  private resolveFlatValue(code: string): unknown {
    if (!this.model) {
      return '';
    }
    const flatKey = this.resolveFlatKey(code);
    if (!flatKey) {
      return '';
    }
    return (this.model as Record<string, unknown>)[flatKey];
  }

  private setFlatValue(code: string, value: string): void {
    if (!this.model) {
      return;
    }
    const flatKey = this.resolveFlatKey(code);
    if (!flatKey) {
      return;
    }
    (this.model as Record<string, unknown>)[flatKey] = value;
  }

  private resolveFlatKey(code: string): string | null {
    if (!code) {
      return null;
    }
    if (Array.isArray(this.field.key) && this.field.key.length === 1) return `${this.field.key[0]}_${code}`;
    if (typeof this.field.key === 'string') {
      return `${this.field.key}_${code}`;
    }
    if (typeof this.field.key === 'number') {
      return `${String(this.field.key)}_${code}`;
    }
    return null;
  }
}
