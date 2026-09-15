import { Component, OnInit } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';
import type { SurveyStructureMatrix, SurveyStructureOption, SurveyStructureResponseEncoding } from 'survey-structure';
import { getMatrixResponseValue, setMatrixResponseValue, isMatrixSelection, encodeMatrixSelection } from 'formly-form-parser';

interface MatrixProps extends FormlyFieldProps {
  locale?: string;
  help?: string;
  matrix: SurveyStructureMatrix;
  responseEncoding?: SurveyStructureResponseEncoding;
}

@Component({
  standalone: false,
  selector: 'formly-field-matrix',
  templateUrl: './formly-field-matrix.component.html',
  styleUrls: ['./formly-field-matrix.component.scss'],
})
export class FormlyFieldMatrixComponent extends FieldType<FieldTypeConfig<MatrixProps>> implements OnInit {
  get noAnswerLabel(): string { return String(this.props['locale'] ?? 'en').startsWith('es') ? 'Sin respuesta' : 'No answer'; }
  get matrixModel(): SurveyStructureMatrix { return this.props.matrix; }
  get rows(): SurveyStructureOption[] { return this.matrixModel.rows; }
  get columns(): SurveyStructureOption[] { return this.matrixModel.columns; }
  isSingleMode(): boolean { return this.matrixModel.mode === 'single'; }
  isMultipleMode(): boolean { return this.matrixModel.mode === 'multiple'; }
  isTextMode(): boolean { return this.matrixModel.mode === 'text'; }
  isNumberMode(): boolean { return this.matrixModel.mode === 'number'; }
  isDualMode(): boolean { return this.matrixModel.mode === 'dual-single'; }
  scaleOptions(code: string): SurveyStructureOption[] {
    return this.matrixModel.mode === 'dual-single' ? this.matrixModel.columns.find(column => column.code === code)?.options ?? [] : [];
  }

  /** Hydrate only answers that exist. Mounting a field does not answer its cells. */
  ngOnInit(): void {
    let answer = this.formControl.value;
    for (const row of this.rows) {
      for (const column of this.isSingleMode() ? [undefined] : this.columns.map(item => item.code)) {
        const flatKey = this.flatKey(row.code, column);
        const nested = getMatrixResponseValue(answer, row.code, column);
        const value = nested !== undefined ? nested : this.model?.[flatKey];
        if (value !== undefined) answer = setMatrixResponseValue(answer, row.code, column, value as string | number | boolean | null);
        if (this.model) delete this.model[flatKey];
      }
    }
    if (answer !== this.formControl.value) this.formControl.setValue(answer);
  }

  isChecked(row: string, column: string): boolean {
    return isMatrixSelection(this.cellValue(row, column), this.props.responseEncoding);
  }
  isSelected(row: string, column: string): boolean { return this.cellValue(row) === column; }
  textValue(row: string, column: string): string { return String(this.cellValue(row, column) ?? ''); }

  selectSingle(row: string, column: string): void {
    if (this.columns.some(item => item.code === column)) this.writeCell(row, undefined, column);
  }
  selectMultiple(row: string, column: string, checked: boolean): void {
    this.writeCell(row, column, encodeMatrixSelection(checked, this.props.responseEncoding));
  }
  onCheckboxChange(row: string, column: string, event: Event): void {
    this.selectMultiple(row, column, (event as CustomEvent<{ checked: boolean }>).detail.checked);
  }
  onTextInput(row: string, column: string, event: Event): void {
    this.writeCell(row, column, (event.target as HTMLInputElement).value);
  }
  onAdvancedInput(row: string, column: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.writeCell(row, column, input.value === '' ? null : input.valueAsNumber);
  }
  selectScaleOption(row: string, column: string, code: string): void {
    if (code === '' || this.scaleOptions(column).some(option => option.code === code)) this.writeCell(row, column, code);
  }
  private cellValue(row: string, column?: string): unknown {
    return getMatrixResponseValue(this.formControl.value, row, column);
  }
  private flatKey(row: string, column?: string): string {
    return [String(this.field.key), row, column].filter(value => value !== undefined).join('_');
  }
  private writeCell(row: string, column: string | undefined, value: string | number | boolean | null): void {
    if (this.formControl.disabled) return;
    this.formControl.setValue(setMatrixResponseValue(this.formControl.value, row, column, value));
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
  }
}
