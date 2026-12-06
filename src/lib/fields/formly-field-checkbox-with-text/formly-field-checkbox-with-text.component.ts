import { Component, OnInit } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';
import { getFormlyUiDictionary } from '../../i18n/formly-ui.i18n';
import type { SurveyStructureOtherResponse, SurveyStructureResponseEncoding } from 'survey-structure';

interface CheckboxWithTextOption {
  code?: string;
  label: string;
  value: string;
  comment?: string;
  disabled?: boolean;
}

interface CheckboxWithTextProps extends FormlyFieldProps {
  locale?: string;
  label?: string;
  help?: string;
  options?: CheckboxWithTextOption[];
  otherWithComment?: boolean;
  commentResponseKeys?: Record<string, string>;
  otherPlaceholder?: string;
  otherResponse?: SurveyStructureOtherResponse;
  responseEncoding?: SurveyStructureResponseEncoding;
}

@Component({
  standalone: false,
  selector: 'formly-field-checkbox-with-text',
  templateUrl: './formly-field-checkbox-with-text.component.html',
  styleUrls: ['./formly-field-checkbox-with-text.component.scss'],
})
export class FormlyFieldCheckboxWithTextComponent extends FieldType<FieldTypeConfig<CheckboxWithTextProps>> implements OnInit {
  private get otherOptionCode(): string {
    return this.props.otherResponse?.code ?? '-oth-';
  }

  ngOnInit(): void {
    if (!Array.isArray(this.formControl.value)) {
      this.formControl.setValue([], { emitEvent: false });
    }
    this.syncFromFlatModel();
  }

  /**
   * Keep template-safe options access.
   */
  get checkboxOptions(): CheckboxWithTextOption[] {
    return Array.isArray(this.props.options) ? this.props.options : [];
  }

  isSelected(option: CheckboxWithTextOption): boolean {
    const optionValue = this.resolveOptionValue(option);
    if (!optionValue) {
      return false;
    }
    return this.selectedValues.includes(optionValue);
  }

  onToggleOption(checked: boolean, option: CheckboxWithTextOption): void {
    const optionValue = this.resolveOptionValue(option);
    if (!optionValue) {
      return;
    }
    const nextValues = checked
      ? Array.from(new Set([...this.selectedValues, optionValue]))
      : this.selectedValues.filter((value) => value !== optionValue);
    this.formControl.setValue(nextValues);
    this.setFlatSelectionValue(optionValue, checked);
    if (!checked) {
      this.setFlatCommentValue(optionValue, '');
      if (this.isOtherOption(option)) {
        this.clearOtherValue();
        this.setFlatCommentValue(this.otherOptionCode, '');
      }
    }
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  updateComment(option: CheckboxWithTextOption, comment: string): void {
    const optionKey = this.resolveOptionValue(option);
    if (!optionKey) {
      return;
    }
    if (!this.isSelected(option)) {
      return;
    }
    this.setFlatCommentValue(optionKey, comment);
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  getComment(option: CheckboxWithTextOption): string {
    const optionKey = this.resolveOptionValue(option);
    if (!optionKey) {
      return '';
    }
    return this.resolveFlatCommentValue(optionKey) || String(option.comment ?? '');
  }

  isCommentEnabled(option: CheckboxWithTextOption): boolean {
    return this.isSelected(option);
  }

  isOtherOption(option: CheckboxWithTextOption): boolean {
    const optionKey = this.resolveOptionValue(option);
    return optionKey === this.otherOptionCode;
  }

  get otherValueLabel(): string {
    return `${this.dictionary.fields.otherSpecifyLabel}`;
  }

  get otherValuePlaceholder(): string {
    return `${this.props.otherPlaceholder ?? this.dictionary.fields.otherSpecifyPlaceholder}`;
  }

  get otherValue(): string {
    if (!this.model || !this.fieldKey) {
      return '';
    }
    const key = this.props.otherResponse?.textResponseKey ?? `${this.fieldKey}_OTHER_value`;
    return `${(this.model as Record<string, unknown>)[key] ?? ''}`;
  }

  get isOtherSelected(): boolean {
    return this.selectedValues.includes(this.otherOptionCode);
  }

  updateOtherValue(value: string): void {
    if (!this.model || !this.fieldKey) {
      return;
    }
    if (!this.isOtherSelected) {
      return;
    }
    const key = this.props.otherResponse?.textResponseKey ?? `${this.fieldKey}_OTHER_value`;
    (this.model as Record<string, unknown>)[key] = value;
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  trackByOption(index: number, option: CheckboxWithTextOption): string {
    return option.code ?? option.value ?? String(index);
  }

  get commentPlaceholder(): string {
    return `${this.dictionary.fields.commentPlaceholder}`;
  }

  toText(value: unknown): string {
    return String(value ?? '');
  }

  private get selectedValues(): string[] {
    return Array.isArray(this.formControl.value) ? this.formControl.value : [];
  }

  private get dictionary() {
    return getFormlyUiDictionary(this.props.locale);
  }

  private syncFromFlatModel(): void {
    if (!this.model || !this.fieldKey) {
      return;
    }
    const selectedFromFlat: string[] = [];
    this.checkboxOptions.forEach((option) => {
      const optionCode = this.resolveOptionValue(option);
      if (!optionCode) {
        return;
      }
      const selection = this.resolveFlatSelectionValue(optionCode);
      if (Object.is(selection, this.selectedStoredValue)) {
        selectedFromFlat.push(optionCode);
      }

      if (!this.resolveFlatCommentValue(optionCode)) {
        this.setFlatCommentValue(optionCode, `${option?.comment ?? ''}`);
      }
    });

    const fallbackSelected = this.selectedValues;
    if (!selectedFromFlat.length && fallbackSelected.length) {
      fallbackSelected.forEach((value) => this.setFlatSelectionValue(value, true));
      this.checkboxOptions
        .map((option) => this.resolveOptionValue(option))
        .filter((value): value is string => !!value)
        .forEach((optionCode) => {
          if (!fallbackSelected.includes(optionCode)) {
            this.setFlatSelectionValue(optionCode, false);
          }
        });
      this.formControl.setValue(fallbackSelected, { emitEvent: false });
    } else {
      this.formControl.setValue(selectedFromFlat, { emitEvent: false });
      this.checkboxOptions
        .map((option) => this.resolveOptionValue(option))
        .filter((value): value is string => !!value)
        .forEach((optionCode) => {
          if (selectedFromFlat.length && !selectedFromFlat.includes(optionCode)) {
            this.setFlatSelectionValue(optionCode, false);
          }
        });
    }

    if (this.props.otherResponse) {
      const otherValueKey = this.props.otherResponse.textResponseKey;
      const rawOtherValue = (this.model as Record<string, unknown>)[otherValueKey];
      if (typeof rawOtherValue !== 'string') (this.model as Record<string, unknown>)[otherValueKey] = '';
    }
  }

  private resolveFlatSelectionValue(optionCode: string): unknown {
    if (!this.model || !this.fieldKey) {
      return '';
    }
    if (optionCode === this.otherOptionCode) {
      const otherText = this.otherValue.trim();
      return otherText ? this.selectedStoredValue : this.unselectedStoredValue;
    }
    const key = `${this.fieldKey}_${optionCode}`;
    return (this.model as Record<string, unknown>)[key];
  }

  private setFlatSelectionValue(optionCode: string, selected: boolean): void {
    if (!this.model || !this.fieldKey) {
      return;
    }
    if (optionCode === this.otherOptionCode) {
      if (!selected) this.clearOtherValue();
      return;
    }
    const key = `${this.fieldKey}_${optionCode}`;
    (this.model as Record<string, unknown>)[key] = selected
      ? this.selectedStoredValue
      : this.unselectedStoredValue;
  }

  private resolveFlatCommentValue(optionCode: string): string {
    if (!this.model || !this.fieldKey) {
      return '';
    }
    const key = this.commentKey(optionCode);
    return `${(this.model as Record<string, unknown>)[key] ?? ''}`;
  }

  private setFlatCommentValue(optionCode: string, comment: string): void {
    if (!this.model || !this.fieldKey) {
      return;
    }
    const key = this.commentKey(optionCode);
    (this.model as Record<string, unknown>)[key] = comment;
  }

  private commentKey(code: string): string {
    return code === this.otherOptionCode
      ? this.props.otherResponse?.commentResponseKey ?? `${this.fieldKey}_OTHER_comment`
      : this.props.commentResponseKeys?.[code] ?? `${this.fieldKey}_${code}_comment`;
  }

  private get fieldKey(): string | null {
    const rawKey = this.field.key;
    if (Array.isArray(rawKey) && rawKey.length === 1) return String(rawKey[0]);
    if (typeof rawKey === 'string') {
      return rawKey;
    }
    if (typeof rawKey === 'number') {
      return String(rawKey);
    }
    return null;
  }

  private resolveOptionValue(option: CheckboxWithTextOption): string {
    return `${option?.value ?? option?.code ?? ''}`.trim();
  }

  private clearOtherValue(): void {
    if (!this.model || !this.fieldKey) {
      return;
    }
    const key = this.props.otherResponse?.textResponseKey ?? `${this.fieldKey}_OTHER_value`;
    (this.model as Record<string, unknown>)[key] = '';
  }

  private get selectedStoredValue(): unknown {
    return this.props.responseEncoding?.selectedValue ?? true;
  }

  private get unselectedStoredValue(): unknown {
    return this.props.responseEncoding?.unselectedValue ?? false;
  }
}
