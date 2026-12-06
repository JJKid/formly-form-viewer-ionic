import { FormlyFieldDateDropdownComponent } from './fields/formly-field-date-dropdown.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { IonicModule } from '@ionic/angular';
import { ConfigOption, FormlyModule } from '@ngx-formly/core';
import { FormlyIonicModule } from '@ngx-formly/ionic';
import { PanelWrapperModule } from './panel/panel-wrapper.module';
import { PanelWrapperComponent } from './panel/panel-wrapper.component';
import { QuestionTimerWrapper } from './panel/question-timer.wrapper';
import { FormlyFieldCheckboxWithTextComponent } from './fields/formly-field-checkbox-with-text/formly-field-checkbox-with-text.component';
import { FormlyFieldGenderComponent } from './fields/formly-field-gender/formly-field-gender.component';
import { FormlyFieldMatrixComponent } from './fields/formly-field-matrix/formly-field-matrix.component';
import { FormlyFieldMultipleInputComponent } from './fields/formly-field-multiple-input/formly-field-multiple-input.component';
import { FormlyFieldNOptionRadioComponent } from './fields/formly-field-n-option-radio/formly-field-n-option-radio.component';
import { FormlyFieldRankingComponent } from './fields/formly-field-ranking/formly-field-ranking.component';
import { FormlyFieldRepeatComponent } from './fields/formly-field-repeat/formly-field-repeat.component';
import { FormlyFieldSelectInlineComponent } from './fields/formly-field-select-inline/formly-field-select-inline.component';
import { FormlyFieldStepperComponent } from './fields/formly-field-stepper/formly-field-stepper.component';

/** Register capture controls; survey design and persistence remain in the host. */
export function withFormlyIonicControls(): ConfigOption {
  return { types: [
    { name: 'date-dropdown', component: FormlyFieldDateDropdownComponent },
    { name: 'month-day', component: FormlyFieldDateDropdownComponent },
    { name: 'checkboxWithText', component: FormlyFieldCheckboxWithTextComponent },
    { name: 'gender', component: FormlyFieldGenderComponent },
    { name: 'matrix', component: FormlyFieldMatrixComponent },
    { name: 'multiple-input', component: FormlyFieldMultipleInputComponent },
    { name: 'nOptionRadio', component: FormlyFieldNOptionRadioComponent },
    { name: 'rating', component: FormlyFieldNOptionRadioComponent },
    { name: 'ranking', component: FormlyFieldRankingComponent },
    { name: 'repeat', component: FormlyFieldRepeatComponent },
    { name: 'selectInline', component: FormlyFieldSelectInlineComponent },
    { name: 'stepper', component: FormlyFieldStepperComponent },
  ], wrappers: [
    { name: 'panel', component: PanelWrapperComponent },
    { name: 'question-timer', component: QuestionTimerWrapper },
  ] };
}

@NgModule({
  imports: [FormlyFieldDateDropdownComponent, CommonModule, FormsModule, ReactiveFormsModule, DragDropModule, IonicModule, FormlyModule, FormlyIonicModule, PanelWrapperModule],
  declarations: [FormlyFieldCheckboxWithTextComponent, FormlyFieldGenderComponent, FormlyFieldMatrixComponent, FormlyFieldMultipleInputComponent, FormlyFieldNOptionRadioComponent, FormlyFieldRankingComponent, FormlyFieldRepeatComponent, FormlyFieldSelectInlineComponent, FormlyFieldStepperComponent],
  exports: [FormlyFieldCheckboxWithTextComponent, FormlyFieldGenderComponent, FormlyFieldMatrixComponent, FormlyFieldMultipleInputComponent, FormlyFieldNOptionRadioComponent, FormlyFieldRankingComponent, FormlyFieldRepeatComponent, FormlyFieldSelectInlineComponent, FormlyFieldStepperComponent, FormlyModule, FormlyIonicModule, PanelWrapperModule],
})
export class FormlyIonicControlsModule {}
