import { Component, OnInit } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';
import { getFormlyUiDictionary } from '../../i18n/formly-ui.i18n';
import type { SurveyStructureOtherResponse, SurveyStructureResponseEncoding } from 'survey-structure';

interface SelectInlineOption {
  code?: string;
  label: string;
  value: string;
  disabled?: boolean;
}

interface SelectInlineProps extends FormlyFieldProps {
  locale?: string;
  label?: string;
  help?: string;
  multiple?: boolean;
  options?: SelectInlineOption[];
  otherWithComment?: boolean;
  otherPlaceholder?: string;
  commentWithSelection?: boolean;
  commentResponseKey?: string;
  commentPlaceholder?: string;
  otherResponse?: SurveyStructureOtherResponse;
  responseEncoding?: SurveyStructureResponseEncoding;
}

@Component({
  standalone: false,
  selector: 'formly-field-select-inline',
  templateUrl: './formly-field-select-inline.component.html',
  styleUrls: ['./formly-field-select-inline.component.scss'],
})
export class FormlyFieldSelectInlineComponent extends FieldType<FieldTypeConfig<SelectInlineProps>> implements OnInit {
  private get otherOptionCode(): string {
    return this.props.otherResponse?.code ?? '-oth-';
  }

  ngOnInit(): void {
    if (this.isMultiple) {
      if (!Array.isArray(this.formControl.value)) {
        this.formControl.setValue([], { emitEvent: false });
      }
      // Mounting an unanswered control must not create negative answers.
      if (this.selectedValues.length) this.syncMultipleFlatKeys(this.selectedValues);
    }
    this.syncOtherFlatKeys();
  }

  get isMultiple(): boolean {
    return !!this.props.multiple;
  }

  get selectOptions(): SelectInlineOption[] {
    return Array.isArray(this.props.options) ? this.props.options : [];
  }

  get showOtherCommentInput(): boolean {
    return !!this.props.otherWithComment && this.hasOtherOption;
  }

  get showSelectionCommentInput(): boolean {
    return !!this.props.commentWithSelection;
  }

  get otherPlaceholder(): string {
    return `${this.props.otherPlaceholder ?? this.dictionary.fields.otherSpecifyPlaceholder}`;
  }

  get selectionCommentPlaceholder(): string {
    return `${this.props.commentPlaceholder ?? this.dictionary.fields.commentPlaceholder}`;
  }

  get selectionCommentLabel(): string {
    return `${this.dictionary.fields.commentPlaceholder}`;
  }

  get selectionComment(): string {
    return `${this.resolveSelectionComment()}`;
  }

  get otherLabel(): string {
    return `${this.dictionary.fields.otherSpecifyLabel}`;
  }

  get otherComment(): string {
    return `${this.resolveOtherComment()}`;
  }

  get isOtherSelected(): boolean {
    if (this.isMultiple) {
      return this.selectedValues.includes(this.otherOptionCode);
    }
    return `${this.formControl.value ?? ''}` === this.otherOptionCode;
  }

  isChecked(optionValue: string): boolean {
    return this.selectedValues.includes(optionValue);
  }

  isSingleChecked(optionValue: string): boolean {
    return `${this.formControl.value ?? ''}` === `${optionValue ?? ''}`;
  }

  onToggleSingle(checked: boolean, optionValue: string): void {
    const currentValue = `${this.formControl.value ?? ''}`;
    const isCurrentOption = currentValue === `${optionValue ?? ''}`;

    if (checked) {
      this.formControl.setValue(optionValue);
    } else if (isCurrentOption) {
      this.formControl.setValue(null);
    } else {
      return;
    }

    if (!checked || optionValue !== this.otherOptionCode) {
      this.clearOtherComment();
    }
    this.syncOtherFlatKeys();
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  onToggleMultiple(checked: boolean, optionValue: string): void {
    const nextValues = checked
      ? Array.from(new Set([...this.selectedValues, optionValue]))
      : this.selectedValues.filter((value) => value !== optionValue);
    this.formControl.setValue(nextValues);
    if (!checked && optionValue === this.otherOptionCode) {
      this.clearOtherComment();
    }
    this.syncMultipleFlatKeys(nextValues);
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  updateOtherComment(value: string): void {
    if (!this.model || !this.field.key) {
      return;
    }
    if (!this.isOtherSelected) {
      return;
    }
    const key = this.resolveOtherCommentModelKey();
    if (!key) {
      return;
    }
    (this.model as Record<string, unknown>)[key] = value;
    this.syncOtherFlatKeys();
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  updateSelectionComment(value: string): void {
    if (!this.model || !this.field.key || !this.props.commentWithSelection) {
      return;
    }
    const key = this.resolveSelectionCommentModelKey();
    if (!key) {
      return;
    }
    (this.model as Record<string, unknown>)[key] = value;
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  trackByOption(index: number, option: SelectInlineOption): string {
    return option.code ?? option.value ?? String(index);
  }

  isOtherOption(option: SelectInlineOption): boolean {
    const code = `${option?.code ?? option?.value ?? ''}`.trim();
    return code === this.otherOptionCode;
  }

  toText(value: unknown): string {
    return String(value ?? '');
  }

  private get selectedValues(): string[] {
    return Array.isArray(this.formControl.value) ? this.formControl.value : [];
  }

  private get hasOtherOption(): boolean {
    return this.selectOptions.some((option) => this.isOtherOption(option));
  }

  private get dictionary() {
    return getFormlyUiDictionary(this.props.locale);
  }

  private resolveOtherComment(): string {
    if (!this.model || !this.field.key) {
      return '';
    }
    const key = this.resolveOtherCommentModelKey();
    if (!key) {
      return '';
    }
    return `${(this.model as Record<string, unknown>)[key] ?? ''}`;
  }

  private resolveSelectionComment(): string {
    if (!this.model || !this.field.key) {
      return '';
    }
    const key = this.resolveSelectionCommentModelKey();
    if (!key) {
      return '';
    }
    return `${(this.model as Record<string, unknown>)[key] ?? ''}`;
  }

  private resolveOtherCommentModelKey(): string | null {
    const baseKey = this.fieldKey;
    if (!baseKey || !this.hasOtherOption) {
      return null;
    }
    return this.props.otherResponse?.textResponseKey ?? `${baseKey}_OTHER_value`;
  }

  private clearOtherComment(): void {
    if (!this.model || !this.field.key) {
      return;
    }
    const key = this.resolveOtherCommentModelKey();
    if (!key) {
      return;
    }
    (this.model as Record<string, unknown>)[key] = '';
  }

  private resolveSelectionCommentModelKey(): string | null {
    const baseKey = this.fieldKey;
    if (!baseKey) {
      return null;
    }
    return this.props.commentResponseKey ?? `${baseKey}_comment`;
  }

  private syncMultipleFlatKeys(selectedValues: string[]): void {
    if (!this.model || !this.fieldKey) {
      return;
    }

    const safeSelectedValues = Array.isArray(selectedValues) ? selectedValues : [];
    this.selectOptions.forEach((option) => {
      const optionCode = `${option?.code ?? option?.value ?? ''}`.trim();
      if (!optionCode) {
        return;
      }
      if (optionCode === this.otherOptionCode) {
        return;
      }
      const flatKey = `${this.fieldKey}_${optionCode}`;
      (this.model as Record<string, unknown>)[flatKey] = safeSelectedValues.includes(optionCode)
        ? this.props.responseEncoding?.selectedValue ?? true
        : this.props.responseEncoding?.unselectedValue ?? false;
    });
    this.syncOtherFlatKeys();
  }

  private syncOtherFlatKeys(): void {
    if (!this.model || !this.fieldKey || !this.props.otherWithComment) {
      return;
    }
    if (!this.isOtherSelected) {
      this.clearOtherComment();
    }
  }

  private get fieldKey(): string | null {
    if (Array.isArray(this.field.key) && this.field.key.length === 1) return String(this.field.key[0]);
    if (typeof this.field.key === 'string') {
      return this.field.key;
    }
    if (typeof this.field.key === 'number') {
      return String(this.field.key);
    }
    return null;
  }
}
