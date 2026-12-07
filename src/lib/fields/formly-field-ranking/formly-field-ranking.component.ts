import { Component, OnInit } from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';

interface RankingOption {
  code?: string;
  label: string;
  value: string;
  disabled?: boolean;
}

interface RankingProps extends FormlyFieldProps {
  locale?: string;
  label?: string;
  help?: string;
  rankingAvailableLabel?: string;
  rankingSelectedLabel?: string;
  options?: RankingOption[];
}

@Component({
  standalone: false,
  selector: 'formly-field-ranking',
  templateUrl: './formly-field-ranking.component.html',
  styleUrls: ['./formly-field-ranking.component.scss'],
})
export class FormlyFieldRankingComponent extends FieldType<FieldTypeConfig<RankingProps>> implements OnInit {
  get spanish(): boolean { return String(this.props['locale'] ?? 'en').startsWith('es'); }
  ngOnInit(): void {
    if (this.formControl.value != null) this.syncControlValue(this.resolveInitialOrder(), false);
  }

  get rankingOptions(): RankingOption[] {
    const byCode = new Map(this.rankingOptionSource.map((option) => [this.resolveOptionCode(option), option]));
    return this.currentOrder
      .map((code) => byCode.get(code))
      .filter((option): option is RankingOption => !!option);
  }

  get availableOptions(): RankingOption[] {
    return this.rankingOptionSource.filter(option => !this.currentOrder.includes(this.resolveOptionCode(option)));
  }

  addOption(option: RankingOption): void {
    if (this.formControl.disabled || option.disabled || !this.availableOptions.includes(option)) return;
    this.syncControlValue([...this.currentOrder, this.resolveOptionCode(option)]);
  }

  removeOption(index: number): void {
    if (this.formControl.disabled) return;
    this.syncControlValue(this.currentOrder.filter((_, position) => position !== index));
  }

  drop(event: CdkDragDrop<RankingOption[]>): void {
    if (this.formControl.disabled || event.previousIndex === event.currentIndex) {
      return;
    }
    const nextOrder = [...this.currentOrder];
    moveItemInArray(nextOrder, event.previousIndex, event.currentIndex);
    this.syncControlValue(nextOrder);
  }

  moveUp(index: number): void {
    if (this.formControl.disabled || index <= 0) {
      return;
    }
    this.moveOption(index, index - 1);
  }

  moveDown(index: number): void {
    if (this.formControl.disabled || index >= this.currentOrder.length - 1) {
      return;
    }
    this.moveOption(index, index + 1);
  }

  trackByOption(index: number, option: RankingOption): string {
    const optionCode = `${option?.code ?? option?.value ?? ''}`.trim();
    return optionCode || String(index);
  }

  toText(value: unknown): string {
    return String(value ?? '');
  }

  private moveOption(fromIndex: number, toIndex: number): void {
    const nextOrder = [...this.currentOrder];
    moveItemInArray(nextOrder, fromIndex, toIndex);
    this.syncControlValue(nextOrder);
  }

  private syncControlValue(order: string[], emitEvent = true): void {
    this.formControl.setValue(order, { emitEvent });
    if (!emitEvent) {
      return;
    }
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.updateValueAndValidity();
  }

  private resolveInitialOrder(): string[] {
    const validCodes = this.rankingOptionSource
      .map((option) => this.resolveOptionCode(option))
      .filter((code) => !!code);
    const currentValue = Array.isArray(this.formControl.value)
      ? this.formControl.value.map((value) => `${value ?? ''}`.trim()).filter((value) => !!value)
      : [];
    const knownCurrent = currentValue.filter((code) => validCodes.includes(code));
    return [...new Set(knownCurrent)];
  }

  private get rankingOptionSource(): RankingOption[] {
    return Array.isArray(this.props.options) ? this.props.options : [];
  }

  private get currentOrder(): string[] {
    return this.resolveInitialOrder();
  }

  private resolveOptionCode(option: RankingOption): string {
    return `${option?.code ?? option?.value ?? ''}`.trim();
  }
}
