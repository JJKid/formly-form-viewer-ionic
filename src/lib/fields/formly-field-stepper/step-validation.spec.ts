import { ElementRef } from '@angular/core';
import { fakeAsync, tick } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import type { FormlyFieldConfig } from '@ngx-formly/core';
import { collectInvalidLeafIssues, hasVisibleContent, isStepValid, markCurrentStepTouched } from './step-validation';
import { FormlyFieldStepperComponent } from './formly-field-stepper.component';

describe('Stepper validation and navigation', () => {
  it('dispatches capture without claiming it was saved before the host confirms it', () => {
    const formElement = document.createElement('form');
    const button = document.createElement('button');
    button.type = 'button';
    formElement.append(button);
    const stepper = new FormlyFieldStepperComponent(new ElementRef(formElement));
    stepper.field = { form: new FormGroup({}), formControl: new FormControl(), props: { responseState: { canSaveResponses: true } } };
    const submit = spyOn(formElement, 'requestSubmit');
    button.addEventListener('click', event => stepper.submitFromStepper(event));
    button.click();
    expect(submit).toHaveBeenCalledTimes(1);
    expect(stepper.completionState).toBeNull();
    stepper.props.responseState = { canSaveResponses: false };
    button.click();
    expect(submit).toHaveBeenCalledTimes(1);
    expect(stepper.completionState).toBe('completed_preview_not_saved');
  });

  it('ignores hidden required leaves and validates the visible nested field', () => {
    const hidden: FormlyFieldConfig = { key: 'HIDDEN', hide: true, formControl: new FormControl('', Validators.required) };
    const visible: FormlyFieldConfig = { key: 'Q01', props: { label: 'Question 1' }, formControl: new FormControl('', Validators.required) };
    const group: FormlyFieldConfig = { fieldGroup: [hidden, { fieldGroup: [visible] }] };
    expect(hasVisibleContent(group)).toBeTrue();
    expect(isStepValid(group)).toBeFalse();
    const issues = collectInvalidLeafIssues(group, 'es');
    expect(issues.length).toBe(1);
    expect(issues[0].label).toBe('Question 1');
    expect(issues[0].type).toBe('missing');
    markCurrentStepTouched(group);
    expect(visible.formControl?.touched).toBeTrue();
    visible.formControl?.setValue('Answer');
    expect(isStepValid(group)).toBeTrue();
    expect(collectInvalidLeafIssues(group)).toEqual([]);
  });

  it('identifies missing multiple-input rows in nested and flat response models', () => {
    const control = new FormControl({ ROW1: 'Answer' });
    control.setErrors({ completeAll: true });
    const field: FormlyFieldConfig = {
      key: 'Q01', type: 'multiple-input', formControl: control,
      props: { label: 'Question 1', subquestions: [{ code: 'ROW1', label: 'Row 1' }, { code: 'ROW2', label: 'Row 2' }] },
    };
    expect(collectInvalidLeafIssues(field).map(issue => issue.label)).toEqual(['Question 1: Row 2']);
    const flatField: FormlyFieldConfig = { ...field, model: { Q01_ROW2: 'Flat answer' } };
    expect(collectInvalidLeafIssues(flatField).some(issue => issue.label.endsWith('Row 2'))).toBeFalse();
  });

  it('does not queue multiple delayed next actions and cancels navigation on destruction', fakeAsync(() => {
    const stepper = new FormlyFieldStepperComponent(new ElementRef(document.createElement('div')));
    stepper.field = { formControl: new FormControl(), props: { navigationDelay: 1 }, fieldGroup: [{ key: 'Q01' }, { key: 'Q02' }, { key: 'Q03' }] };
    spyOn(window, 'scrollTo');
    stepper.ngDoCheck();
    stepper.nextStep();
    stepper.nextStep();
    tick(1000);
    expect(stepper.currentStepIndex).toBe(1);
    stepper.ngDoCheck();
    stepper.nextStep();
    stepper.ngOnDestroy();
    tick(1000);
    expect(stepper.currentStepIndex).toBe(1);
  }));
});
