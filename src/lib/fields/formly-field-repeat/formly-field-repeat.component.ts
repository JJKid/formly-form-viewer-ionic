import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { getFormlyUiDictionary } from '../../i18n/formly-ui.i18n';

@Component({
  standalone: false,
  selector: 'formly-field-repeat',
  templateUrl: './formly-field-repeat.component.html',
  styleUrls: ['./formly-field-repeat.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,

})
export class FormlyFieldRepeatComponent extends FieldType {
  /**
   * Keep template-safe access to nested custom child fields.
   */
  get groupFields(): FormlyFieldConfig[] {
    return Array.isArray(this.field.fieldGroup) ? this.field.fieldGroup : [];
  }

  get containerTitle(): string {
    const dictionary = getFormlyUiDictionary(this.props?.['locale']);
    return String(this.props?.label ?? this.field?.name ?? dictionary.fields.customFieldFallbackTitle);
  }

  isDatetimeField(groupField: FormlyFieldConfig): boolean {
    return `${groupField?.type ?? ''}`.trim() === 'datetime';
  }
}
