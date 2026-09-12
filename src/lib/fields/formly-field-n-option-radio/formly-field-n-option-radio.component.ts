import { Component } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';

export interface RadioOption {
  code?: string;
  label: string;
  value: string;
  disabled?: boolean;
}

/**
 * Props used by this Formly radio field.
 * `options` is filled from the intermediate model during mapping.
 */
interface RadioProps extends FormlyFieldProps {
  label?: string;
  help?: string;
  options?: RadioOption[];
}

@Component({
  standalone: false,
  selector: 'app-formly-field-n-option-radio',
  templateUrl: './formly-field-n-option-radio.component.html',
  styleUrls: ['./formly-field-n-option-radio.component.scss'],
})

export class FormlyFieldNOptionRadioComponent extends FieldType<FieldTypeConfig<RadioProps>> {
  /**
   * Return a valid options list for the template.
   * If options are missing, return [] to avoid template errors.
   */
  get radioOptions(): RadioOption[] {
    return Array.isArray(this.props.options) ? this.props.options : [];
  }

  /**
   * `trackBy` function for `*ngFor`.
   * It gives Angular a stable id for each option so list updates are cleaner.
   *
   * Order of ids:
   * 1) option.code
   * 2) option.value
   * 3) index (last fallback)
   */
  trackByOptionValue(index: number, option: RadioOption): string {
    return option.code ?? option.value ?? String(index);
  }
}
