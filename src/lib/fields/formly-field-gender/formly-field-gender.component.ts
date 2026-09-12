import { Component } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';

interface GenderOption {
  code?: string;
  label: string;
  value: string;
  disabled?: boolean;
}

interface GenderProps extends FormlyFieldProps {
  label?: string;
  help?: string;
  options?: GenderOption[];
}

@Component({
  standalone: false,
  selector: 'formly-field-gender',
  templateUrl: './formly-field-gender.component.html',
  styleUrls: ['./formly-field-gender.component.scss'],
})
export class FormlyFieldGenderComponent extends FieldType<FieldTypeConfig<GenderProps>> {
  /**
   * Keep template-safe options access.
   */
  get genderOptions(): GenderOption[] {
    return Array.isArray(this.props.options) ? this.props.options : [];
  }

  trackByOption(index: number, option: GenderOption): string {
    return option.code ?? option.value ?? String(index);
  }

  getOptionIconClass(option: GenderOption): string {
    const code = `${option?.code ?? ''}`.trim().toLowerCase();
    const value = `${option?.value ?? ''}`.trim().toLowerCase();
    const label = `${option?.label ?? ''}`.trim().toLowerCase();
    const raw = `${code} ${value} ${label}`;
    if (raw.includes('male') || raw.includes('hombre') || raw.includes('mascul')) {
      return 'fa-solid fa-mars';
    }
    if (raw.includes('female') || raw.includes('mujer') || raw.includes('femen')) {
      return 'fa-solid fa-venus';
    }
    return 'fa-solid fa-venus-mars';
  }
}
