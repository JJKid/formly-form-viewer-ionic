import { rankingState, rankingCode, type RankingOption } from 'formly-form-parser';
import { Component, OnInit } from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';

interface RankingProps extends FormlyFieldProps {
  locale?: string;
  label?: string;
  help?: string;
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
    if (this.formControl.value != null) this.syncControlValue(this.currentOrder, false);
  }

  private get ranking() { return rankingState(this.props.options, this.formControl.value); }
  private get currentOrder() { return this.ranking.order; }
  get rankingOptions(): RankingOption[] { return this.ranking.selected; }
  get availableOptions(): RankingOption[] { return this.ranking.available; }

  addOption(option: RankingOption): void {
    if (this.formControl.disabled || option.disabled || !this.availableOptions.includes(option)) return;
    this.syncControlValue([...this.currentOrder, rankingCode(option)]);
  }

  removeOption(index: number): void {
    if (this.formControl.disabled || this.rankingOptions[index]?.disabled) return;
    this.syncControlValue(this.currentOrder.filter((_, position) => position !== index));
  }

  drop(event: CdkDragDrop<RankingOption[]>): void {
    if (this.formControl.disabled || event.previousIndex === event.currentIndex) {
      return;
    }
    this.moveOption(event.previousIndex, event.currentIndex);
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
    const optionCode = rankingCode(option);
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
}
