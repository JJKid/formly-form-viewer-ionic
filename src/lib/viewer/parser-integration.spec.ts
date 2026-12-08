import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IonicModule } from '@ionic/angular';
import { defineCustomElements } from '@ionic/core/loader';
import { FormlyModule, FormlyFieldConfig, FormlyFormOptions } from '@ngx-formly/core';
import { generatePublicationFields, transformSurveyToFormly } from 'formly-form-parser';
import { parseSurveyStructure, SurveyStructureField, SurveyStructureMatrix } from 'survey-structure';
import { FormlyIonicControlsModule, withFormlyIonicControls } from '../ionic-controls.module';
import { FormlyViewerComponent } from './formly-form-viewer.component';

/** Test parser output after JSON transport, not manually maintained copies of Formly fields. */
describe('Ionic viewer with published parser output', () => {
  let fixture: ComponentFixture<FormlyViewerComponent>;
  let viewer: FormlyViewerComponent;

  beforeAll(async () => {
    // Keep Ionic registered but cold so initial rendering cannot depend on another suite.
    await defineCustomElements(window);
  });

  const timerPublication = (action: 'advance' | 'warn-and-advance' | 'lock-answer', required = false, disablePrevious = true) => {
    const survey = parseSurveyStructure({
      surveyStructureVersion: '2.1.0', id: 'timer-test', settings: { layout: 'question' },
      fields: [
        { id: 'before', code: 'BEFORE', type: 'display', label: 'Before the timed question' },
        { id: 'timer', code: 'TIMED', type: 'short-text', label: 'Timed question', required,
          timer: { seconds: 3, action, expiryMessage: 'The time is up', expiryMessageSeconds: 2,
            disableNext: true, disablePrevious,
            warnings: [{ secondsBeforeExpiry: 1, message: 'Almost over ({TIME})' }] },
          ...(required ? { responseValidation: { responseFormatPattern: '^ok$' } } : {}) },
        { id: 'after', code: 'AFTER', type: 'display', label: 'After the timed question' },
      ],
    });
    return JSON.parse(JSON.stringify(generatePublicationFields(survey, { locale: 'en' }))) as FormlyFieldConfig[];
  };

  const publication = (fields: SurveyStructureField[]): FormlyFieldConfig[] => JSON.parse(JSON.stringify(
    transformSurveyToFormly({ surveyStructureVersion: '2.1.0', id: 'test', fields }, { typeMap: { custom: 'repeat' } }).formlyFields,
  ));
  const matrixField = (mode: SurveyStructureMatrix['mode']): SurveyStructureField => parseSurveyStructure({
    surveyStructureVersion: '2.1.0', id: 'test', fields: [{ id: 'matrix', code: 'MATRIX', type: 'matrix', label: 'Question 1',
      matrix: mode === 'dual-single'
        ? { mode, rows: [{ code: 'R1', label: 'Row 1' }], columns: [
          { code: 'S0', label: 'Scale 1', options: [{ code: 'A1', label: 'Option 1' }, { code: 'A2', label: 'Option 2' }] },
          { code: 'S1', label: 'Scale 2', options: [{ code: 'B1', label: 'Option 3' }, { code: 'B2', label: 'Option 4' }] },
        ] }
        : { mode, rows: [{ code: 'R1', label: 'Row 1' }], columns: [
          { code: 'C1', label: 'Column 1' }, { code: 'C2', label: 'Column 2' },
        ] },
    }],
  }).fields[0];

  const render = (fields: SurveyStructureField[], model: Record<string, unknown> = {}, options: FormlyFormOptions = {}) => {
    fixture = TestBed.createComponent(FormlyViewerComponent);
    viewer = fixture.componentInstance;
    fixture.componentRef.setInput('fields', publication(fields));
    fixture.componentRef.setInput('model', model);
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
  };
  const element = <T extends HTMLElement>(selector: string, index = 0): T => {
    const result = fixture.nativeElement.querySelectorAll(selector)[index] as T;
    expect(result).withContext(selector).toBeTruthy();
    return result;
  };
  const click = (selector: string, index = 0) => {
    element(selector, index).click(); fixture.detectChanges();
  };
  const inputValue = (value: string, selector = 'input[type="text"]') => {
    const input = element<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true })); fixture.detectChanges();
  };
  const check = (checked: boolean, index = 0) => {
    element('ion-checkbox', index).dispatchEvent(new CustomEvent('ionChange', { detail: { checked }, bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FormlyViewerComponent, FormlyIonicControlsModule,
      IonicModule.forRoot({ animated: false }), FormlyModule.forRoot(withFormlyIonicControls()), NoopAnimationsModule],
      providers: [provideZoneChangeDetection()],
    }).compileComponents();
  });

  it('keeps a filtered numeric row disabled until its source condition becomes true', async () => {
    const grid = {
      ...matrixField('number'),
      required: true,
      matrix: {
        mode: 'number',
        filteredRows: 'disabled',
        numericChoices: [-0.3, 0.1, 0.5, 0.9],
        rows: [{ code: 'R1', label: 'Row 1', visibility: { condition: {
          type: 'comparison', responseReference: { fieldCode: 'GATE' }, operator: 'equals', value: 'show',
        } } }],
        columns: [{ code: 'C1', label: 'Column 1' }],
      },
    } as SurveyStructureField;
    render([{ id: 'gate', code: 'GATE', type: 'short-text', label: 'Gate' }, grid]);
    const dropdown = (): HTMLSelectElement => fixture.nativeElement.querySelector('formly-field-matrix select');
    expect(dropdown().disabled).toBeTrue();
    expect(Array.from(dropdown().options, option => option.value)).toEqual(['', '-0.3', '0.1', '0.5', '0.9']);
    TestBed.inject(NgZone).run(() => viewer.form.get('GATE')?.setValue('show'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(dropdown().disabled).toBeFalse();
    dropdown().value = '0.1';
    dropdown().dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: 0.1 } });
    viewer.form.get('MATRIX')?.setValue({ R1: { C1: 0.2 } });
    expect(viewer.form.get('MATRIX')?.hasError('matrixCells')).toBeTrue();
    TestBed.inject(NgZone).run(() => viewer.form.get('GATE')?.setValue('hide'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(dropdown().disabled).toBeTrue();
  });

  it('renders a single matrix and captures its selected column code', () => {
    render([matrixField('single')]);
    expect(fixture.nativeElement.querySelectorAll('input[type="radio"]').length).toBe(2);
    click('input[type="radio"]', 1);
    expect(viewer.model['MATRIX']).toEqual({ R1: 'C2' });
    expect(viewer.model['MATRIX_R1']).toBeUndefined();
  });

  it('hydrates flat encoded answers and never selects N simply because it is nonempty', () => {
    render([{ ...matrixField('multiple'), responseEncoding: { selectedValue: 'Y', unselectedValue: 'N' } }],
      { MATRIX_R1_C1: 'N', MATRIX_R1_C2: 'Y' });
    expect(element<HTMLElement & { checked: boolean }>('ion-checkbox').checked).toBeFalse();
    expect(element<HTMLElement & { checked: boolean }>('ion-checkbox', 1).checked).toBeTrue();
    check(true);
    expect(viewer.model['MATRIX_R1_C1']).toBeUndefined();
    check(false, 1);
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: 'Y', C2: 'N' } });
  });

  it('uses boolean selection defaults without answering untouched matrix cells', () => {
    render([matrixField('multiple')]);
    expect(viewer.model['MATRIX'] == null).toBeTrue();
    check(true);
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: true } });
    check(false);
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: false } });
    expect(viewer.model['MATRIX_R1_C2']).toBeUndefined();
  });

  it('honors inverted boolean encoding instead of assuming true means selected', () => {
    render([{ ...matrixField('multiple'), responseEncoding: { selectedValue: false, unselectedValue: true } }],
      { MATRIX: { R1: { C1: false, C2: true } } });
    expect(element<HTMLElement & { checked: boolean }>('ion-checkbox').checked).toBeTrue();
    expect(element<HTMLElement & { checked: boolean }>('ion-checkbox', 1).checked).toBeFalse();
    check(false);
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: true, C2: true } });
  });

  it('renders text matrix inputs and preserves their row/column answers', () => {
    render([matrixField('text')]);
    expect(fixture.nativeElement.querySelectorAll('input[type="text"]').length).toBe(2);
    inputValue('Answer text');
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: 'Answer text' } });
  });

  it('restores numeric matrix validation after JSON and preserves zero and an explicit empty cell', () => {
    render([{ ...matrixField('number'), responseValidation: { min: 0, max: 3, integer: true } }]);
    inputValue('0', 'input[type="number"]');
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: 0 } });
    expect(viewer.form.valid).toBeTrue();
    for (const invalid of ['-1', '4', '1.5']) {
      inputValue(invalid, 'input[type="number"]');
      expect(viewer.form.get('MATRIX')?.hasError('matrixCells')).withContext(invalid).toBeTrue();
    }
    inputValue('', 'input[type="number"]');
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: null } });
    expect(viewer.form.valid).toBeTrue();
  });

  it('renders independent scales and rejects using the other scale option codes', () => {
    render([{ ...matrixField('dual-single'), required: true }]);
    expect(fixture.nativeElement.querySelectorAll('th[scope="colgroup"]').length).toBe(2);
    expect(viewer.form.get('MATRIX')?.hasError('matrixCells')).toBeTrue();
    click('input[type="radio"]', 1);
    expect(viewer.model['MATRIX']).toEqual({ R1: { S0: 'A2' } });
    expect(viewer.form.valid).toBeFalse();
    click('input[type="radio"]', 2);
    expect(viewer.model['MATRIX']).toEqual({ R1: { S0: 'A2', S1: 'B1' } });
    expect(viewer.form.valid).toBeTrue();
    viewer.form.get('MATRIX')?.setValue({ R1: { S0: 'B1', S1: 'B1' } });
    expect(viewer.form.get('MATRIX')?.hasError('matrixCells')).toBeTrue();
  });

  it('offers a localized empty answer for each optional scale', () => {
    render([matrixField('dual-single')]);
    fixture.componentRef.setInput('locale', 'es-MX'); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sin respuesta');
    expect(fixture.nativeElement.querySelectorAll('input[type="radio"]').length).toBe(6);
    click('input[type="radio"]'); click('input[type="radio"]', 2);
    expect(viewer.model['MATRIX']).toEqual({ R1: { S0: '' } });
    expect(viewer.form.valid).toBeTrue();
  });

  for (const mode of ['single', 'multiple', 'text'] as const) {
    it(`does not accept empty ${mode} matrix rows as complete required answers`, () => {
      render([{ ...matrixField(mode), required: true }]);
      viewer.form.get('MATRIX')?.setValue({ R1: {} });
      expect(viewer.form.get('MATRIX')?.hasError('matrixCells')).toBeTrue();
    });
  }

  const ranking: SurveyStructureField = { id: 'rank', code: 'RANK', type: 'ranking', label: 'Ranking', required: true,
    options: [{ code: 'A1', label: 'Option 1' }, { code: 'A2', label: 'Option 2' }],
    responseValidation: { minSelections: 1, maxSelections: 1 } };

  it('starts ranking unanswered and captures only the chosen subset with shared validation limits', () => {
    render([ranking]);
    expect(viewer.model['RANK'] == null).toBeTrue();
    expect(viewer.form.valid).toBeFalse();
    click('ion-item[button]');
    expect(viewer.model['RANK']).toEqual(['A1']);
    expect(viewer.form.valid).toBeTrue();
    click('ion-item[button]');
    expect(viewer.model['RANK']).toEqual(['A1', 'A2']);
    expect(viewer.form.get('RANK')?.hasError('maxSelections')).toBeTrue();
    click('.formly-ranking-actions ion-button');
    expect(viewer.model['RANK']).toEqual(['A2']);
  });

  it('keeps a preloaded partial ranking and allows reordering selected items', async () => {
    render([{ ...ranking, responseValidation: { maxSelections: 2 } }], { RANK: ['A2'] });
    await Promise.all(Array.from(fixture.nativeElement.querySelectorAll('ion-button') as NodeListOf<HTMLIonButtonElement>,
      button => button.componentOnReady()));
    expect(fixture.nativeElement.querySelectorAll('.formly-ranking-item').length).toBe(1);
    const actionLabels = () => Array.from(fixture.nativeElement.querySelectorAll('.formly-ranking-actions .cdk-visually-hidden') as NodeListOf<HTMLElement>,
      label => label.textContent?.trim());
    expect(actionLabels()).toEqual(['Remove from ranking', 'Move item up', 'Move item down']);
    const label = element<HTMLElement>('.formly-ranking-actions .cdk-visually-hidden');
    const button = element<HTMLIonButtonElement>('.formly-ranking-actions ion-button');
    const contentSlot = button.shadowRoot?.querySelector<HTMLSlotElement>('button slot:not([name])');
    expect(contentSlot?.assignedElements()).toContain(label);
    expect(getComputedStyle(label).position).toBe('absolute');
    expect(getComputedStyle(label).width).toBe('1px');
    expect(label.closest('[aria-hidden="true"]')).toBeNull();
    fixture.componentRef.setInput('locale', 'es-MX'); fixture.detectChanges();
    expect(actionLabels()).toEqual(['Quitar del orden', 'Subir opción', 'Bajar opción']);
    click('ion-item[button]');
    await fixture.whenStable();
    expect(viewer.model['RANK']).toEqual(['A2', 'A1']);
    click('.formly-ranking-item:nth-child(2) .formly-ranking-actions ion-button', 1);
    expect(viewer.model['RANK']).toEqual(['A1', 'A2']);
  });

  it('keeps captured answers, the form and host options when labels or locale change', () => {
    const field: SurveyStructureField = { id: 'name', code: 'NAME', type: 'short-text', label: 'Name' };
    const options = { formState: { hostContext: 'keep' } };
    render([field], { NAME: 'Captured answer' }, options);
    const originalForm = viewer.form;
    fixture.componentRef.setInput('fields', publication([{ ...field, label: 'New label' }]));
    fixture.componentRef.setInput('locale', 'es'); fixture.detectChanges();
    expect(viewer.model['NAME']).toBe('Captured answer');
    expect(viewer.form.get('NAME')?.value).toBe('Captured answer');
    expect(viewer.form).toBe(originalForm);
    expect(viewer.options).toBe(options);
    expect(viewer.submitLabel).toBe('Enviar');
  });

  it('executes the generated positive visibility condition as a Formly hide expression', async () => {
    render([
      { id: 'age', code: 'AGE', type: 'number', label: 'Age' },
      { id: 'follow', code: 'FOLLOW', type: 'short-text', label: 'Follow-up', visibility: { condition: {
        type: 'comparison', responseReference: { fieldCode: 'AGE' }, operator: 'greater-than-or-equal', value: 18,
      } } },
    ]);
    expect(viewer.effectiveFields[1].hide).toBeTrue();
    TestBed.inject(NgZone).run(() => viewer.form.get('AGE')?.setValue(18));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(viewer.effectiveFields[1].hide).toBeFalse();
    expect(viewer.effectiveFields[1].expressions?.['hide']).toContain('AGE');
  });

  it('uses canonical defaults only when a captured answer is absent', () => {
    const fields = parseSurveyStructure({ surveyStructureVersion: '2.1.0', id: 'test',
      fields: [{ ...matrixField('number'), defaultValue: { R1: { C1: 2 } } }],
    }).fields;
    render(fields, { MATRIX: { R1: { C1: 0 } } });
    expect(viewer.form.get('MATRIX')?.value).toEqual({ R1: { C1: 0 } });
    expect(element<HTMLInputElement>('input[type="number"]').value).toBe('0');
  });

  it('initializes a declared matrix default after JSON transport when no answer exists', () => {
    render(parseSurveyStructure({ surveyStructureVersion: '2.1.0', id: 'test',
      fields: [{ ...matrixField('number'), defaultValue: { R1: { C1: 2 } } }],
    }).fields);
    expect(viewer.model['MATRIX']).toEqual({ R1: { C1: 2 } });
    expect(element<HTMLInputElement>('input[type="number"]').value).toBe('2');
  });

  it('blocks submission and disables the capture area while the host is saving', () => {
    render([{ id: 'name', code: 'NAME', type: 'short-text', label: 'Name' }]);
    const submitted = jasmine.createSpy('submitted'); viewer.submitForm.subscribe(submitted);
    fixture.componentRef.setInput('submitting', true); fixture.detectChanges();
    viewer.onSubmit();
    expect(submitted).not.toHaveBeenCalled();
    expect(element<HTMLFieldSetElement>('fieldset').disabled).toBeTrue();
    expect(element<HTMLElement & { disabled: boolean }>('.ffv-submit-button').disabled).toBeTrue();
    fixture.componentRef.setInput('submitting', false); fixture.detectChanges(); viewer.onSubmit();
    expect(submitted).toHaveBeenCalledTimes(1);
  });

  it('restores integer validation from JSON and preserves literal punctuation', () => {
    render([{ id: 'i', code: 'I.N[0]', type: 'number', label: 'Integer', responseValidation: { integer: true } }]);
    const control = viewer.form.get(['I.N[0]'])!;
    expect(control).toBeTruthy();
    const submitted = jasmine.createSpy('submitted'); viewer.submitForm.subscribe(submitted);
    control.setValue(1.5); fixture.detectChanges(); viewer.onSubmit();
    expect(control.hasError('integer')).toBeTrue();
    expect(submitted).not.toHaveBeenCalled();
    control.setValue(2); fixture.detectChanges();
    expect(viewer.model['I.N[0]']).toBe(2);
    expect(viewer.model['I']).toBeUndefined();
    expect(viewer.form.valid).toBeTrue();
  });

  it('evaluates custom child conditions against root and sibling answers', async () => {
    render([{ id: 'root', code: 'ROOT', label: 'Root', type: 'short-text' }, {
      id: 'block', code: 'BLOCK', label: 'Block', type: 'custom', childrenFields: [
        { id: 'child', code: 'CHILD', label: 'Child', type: 'short-text' },
        { id: 'dep', code: 'DEP', label: 'Dependent', type: 'short-text', visibility: { condition: {
          type: 'all', conditions: [
            { type: 'answered', responseReference: { fieldCode: 'ROOT' } },
            { type: 'answered', responseReference: { fieldCode: 'CHILD' } },
          ],
        } } },
      ],
    }]);
    const dependent = viewer.effectiveFields[1].fieldGroup![1];
    expect(dependent.hide).toBeTrue();
    TestBed.inject(NgZone).run(() => {
      viewer.form.get('ROOT')?.setValue('yes');
      viewer.form.get(['BLOCK', 'CHILD'])?.setValue('ready');
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(dependent.hide).toBeFalse();
  });

  it('hiding a matrix cannot revive the removed answer through a flat alias', async () => {
    render([{ id: 'root', code: 'ROOT', label: 'Root', type: 'number' },
      { ...matrixField('number'), visibility: { condition: { type: 'comparison',
        responseReference: { fieldCode: 'ROOT' }, operator: 'equals', value: 1 } } },
    ], { ROOT: 1, MATRIX_R1_C1: 7 });
    expect(viewer.form.get('MATRIX')?.value).toEqual({ R1: { C1: 7 } });
    expect(viewer.model['MATRIX_R1_C1']).toBeUndefined();
    TestBed.inject(NgZone).run(() => viewer.form.get('ROOT')?.setValue(0));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(viewer.model['MATRIX']).toBeUndefined();
    expect(viewer.model['MATRIX_R1_C1']).toBeUndefined();
    TestBed.inject(NgZone).run(() => viewer.form.get('ROOT')?.setValue(1));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(viewer.form.get('MATRIX')?.value == null).toBeTrue();
  });

  const mountTimer = (action: 'advance' | 'warn-and-advance' | 'lock-answer', required = false, disablePrevious = true) => {
    render([]);
    fixture.componentRef.setInput('fields', timerPublication(action, required, disablePrevious));
    fixture.detectChanges();
    click('.ls-stepper-actions ion-button', 1);
  };

  it('blocks navigation during the countdown, shows notices and advances after the expiry message', fakeAsync(() => {
    mountTimer('warn-and-advance');
    expect(element('[role="timer"]').textContent).toContain('0:03');
    expect(element<HTMLElement & { disabled: boolean }>('.ls-stepper-actions ion-button', 0).disabled).toBeTrue();
    expect(element<HTMLElement & { disabled: boolean }>('.ls-stepper-actions ion-button', 1).disabled).toBeTrue();
    tick(2_000); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Almost over (0:01)');
    tick(1_000); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('The time is up');
    tick(1_999); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('formly-ionic-question-timer')).toBeTruthy();
    tick(1); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('formly-ionic-question-timer')).toBeNull();
    expect(fixture.nativeElement.querySelector('.survey-display-text')?.textContent).toContain('After the timed question');
    fixture.destroy();
  }));

  it('keeps the normal required and format validators when auto-advance is requested', fakeAsync(() => {
    mountTimer('advance', true);
    const control = viewer.form.get('TIMED')!;
    expect(control.hasError('required')).toBeTrue();
    control.setValue('wrong');
    expect(control.hasError('responseFormatPattern') || control.hasError('pattern')).toBeTrue();
    tick(3_000); fixture.detectChanges();
    expect(control.touched).toBeTrue();
    expect(fixture.nativeElement.querySelector('formly-ionic-question-timer')).toBeTruthy();
    control.setValue('ok'); fixture.detectChanges();
    click('.ls-stepper-actions ion-button', 1);
    expect(fixture.nativeElement.querySelector('formly-ionic-question-timer')).toBeNull();
    fixture.destroy();
  }));

  it('locks interaction at the deadline while preserving the answer and its validation', fakeAsync(() => {
    mountTimer('lock-answer', true);
    const control = viewer.form.get('TIMED')!;
    control.setValue('ok');
    tick(3_000); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('formly-ionic-question-timer [inert]')).toBeTruthy();
    expect(control.enabled).toBeTrue();
    expect(control.value).toBe('ok');
    expect(element<HTMLElement & { disabled: boolean }>('.ls-stepper-actions ion-button', 1).disabled).toBeFalse();
    fixture.destroy();
  }));

  it('disposes an unexpired timer when the respondent returns to the previous question', fakeAsync(() => {
    mountTimer('advance', false, false);
    click('.ls-stepper-actions ion-button');
    expect(fixture.nativeElement.querySelector('formly-ionic-question-timer')).toBeNull();
    tick(4_000); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.survey-display-text')?.textContent).toContain('Before the timed question');
    fixture.destroy();
  }));

  it('captures a recurring leap day and writes a numeric slider value after interaction', () => {
    render([
      { id: 'date', code: 'DATE', type: 'date', label: 'Date', dateValueType: 'month-day',
        rendering: { dateDropdowns: true, dateFormat: 'mdy' } },
      { id: 'slider', code: 'SLIDE', type: 'multiple-input', label: 'Slider',
        subquestions: [{ code: 'R', label: 'Value' }], responseValidation: { numericText: true },
        rendering: { numericSlider: { min: 0, max: 20, step: 2 } } },
    ]);
    const select = (index: number, value: string) => {
      const input = fixture.nativeElement.querySelectorAll('formly-field-date-dropdown select')[index] as HTMLSelectElement;
      input.value = value;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      fixture.detectChanges();
    };
    select(0, '2');
    select(1, '29');
    expect(viewer.model['DATE']).toBe('02-29');
    expect((viewer.model['SLIDE'] as Record<string, string> | undefined)?.['R'] ?? '').toBe('');
    const range = fixture.nativeElement.querySelector('input[type="range"]') as HTMLInputElement;
    range.value = '12';
    range.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(viewer.model['SLIDE']).toEqual({ R: '12' });
  });

  it('updates a slider bound from an earlier answer without overwriting its saved value', () => {
    render([
      { id: 'limit', code: 'LIMIT', type: 'number', label: 'Limit' },
      { id: 'slider', code: 'SLIDE', type: 'multiple-input', label: 'Slider',
        subquestions: [{ code: 'R', label: 'Value' }], responseValidation: { numericText: true },
        rendering: { numericSlider: { min: 0, max: 100, step: 2, references: { max: [{ fieldCode: 'LIMIT' }, 2, { operator: '*' }] } } } },
    ]);
    const range = () => fixture.nativeElement.querySelector('input[type="range"]') as HTMLInputElement;
    viewer.form.get('LIMIT')!.setValue(10);
    fixture.detectChanges();
    expect(range().max).toBe('20');
    range().value = '12';
    range().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    viewer.form.get('LIMIT')!.setValue(5);
    fixture.detectChanges();
    expect(range().max).toBe('10');
    expect(viewer.model['SLIDE']).toEqual({ R: '12' });
  });

  it('renders LimeSurvey button-choice questions instead of leaving their controls blank', () => {
    render([
      { id: 'yes', code: 'Y', type: 'yes-no', label: 'Yes or no',
        options: [{ code: 'Y', label: 'Sí' }, { code: 'N', label: 'No' }], rendering: { widget: 'button-group' } },
      { id: 'gender', code: 'G', type: 'gender', label: 'Gender',
        options: [{ code: 'F', label: 'Femenino' }, { code: 'M', label: 'Masculino' }],
        rendering: { widget: 'button-group' } },
    ]);
    const radios = [...fixture.nativeElement.querySelectorAll('app-formly-field-n-option-radio ion-radio')];
    expect(radios.map(radio => radio.value)).toEqual(['Y', 'N', 'F', 'M']);
  });

  it('uses native comment response keys and omits Other when a question has no Other option', () => {
    render([
      { id: 'list', code: 'LIST', type: 'list-with-comment', label: 'List',
        options: [{ code: 'A', label: 'A' }], commentResponseKey: 'LIST_comment' },
      { id: 'multiple', code: 'MULTI', type: 'multiple-choice-with-comments', label: 'Multiple',
        options: [{ code: 'SQ01', label: 'SQ01', commentResponseKey: 'MULTI_SQ01comment' }] },
    ]);
    const list = fixture.nativeElement.querySelector('formly-field-select-inline ion-checkbox');
    const multi = fixture.nativeElement.querySelector('formly-field-checkbox-with-text ion-checkbox');
    for (const element of [list, multi]) {
      element.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: true, value: 'A' }, bubbles: true }));
    }
    fixture.detectChanges();
    const comment = fixture.nativeElement.querySelector('formly-field-checkbox-with-text ion-input');
    comment.dispatchEvent(new CustomEvent('ionInput', { detail: { value: 'A LimeSurvey comment' }, bubbles: true }));
    fixture.detectChanges();
    expect(viewer.model['MULTI_SQ01comment']).toBe('A LimeSurvey comment');
    expect(viewer.model['MULTI_SQ01_comment']).toBeUndefined();
    expect(viewer.model['LIST_OTHER_value']).toBeUndefined();
  });

});
