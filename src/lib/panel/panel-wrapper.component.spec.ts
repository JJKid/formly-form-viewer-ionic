import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { FormlyFormBuilder, FormlyModule } from '@ngx-formly/core';
import { Subject } from 'rxjs';
import { PanelWrapperComponent } from './panel-wrapper.component';
import { PanelWrapperModule } from './panel-wrapper.module';
import { getFormlyUiDictionary } from '../i18n/formly-ui.i18n';

describe('PanelWrapperComponent', () => {
  let component: PanelWrapperComponent;
  let fixture: ComponentFixture<PanelWrapperComponent>;
  let control: FormControl;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelWrapperModule, FormlyModule.forRoot({ validationMessages: [{
        name: 'required', message: (_error, field) => getFormlyUiDictionary(field.props?.['locale']).validation.required,
      }] })],
    }).compileComponents();
    // A real form initializes its host configuration through the builder.
    TestBed.inject(FormlyFormBuilder);

    fixture = TestBed.createComponent(PanelWrapperComponent);
    component = fixture.componentInstance;
    control = new FormControl('', Validators.required);
    component.field = {
      type: 'input', props: { label: 'Original question', required: true }, formControl: control,
      options: { fieldChanges: new Subject(), showError: () => control.invalid && control.touched },
    };
  });

  for (const locale of ['en-US', 'es-MX']) {
    it(`shows localized validation only after interaction in ${locale} and clears it when valid`, () => {
      component.field.props!['locale'] = locale;
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('formly-validation-message')).toBeNull();
      control.markAsTouched(); fixture.detectChanges();
      const alert = fixture.nativeElement.querySelector('[role="alert"]');
      expect(alert?.textContent.trim()).toBe(getFormlyUiDictionary(locale).validation.required);
      expect(fixture.nativeElement.textContent).toContain('Original question');
      control.setValue('Answered'); fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });
  }

  it('retains the host field custom validation message', () => {
    component.field.validation = { messages: { required: 'Please answer this question.' } };
    control.markAsTouched(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent.trim()).toBe('Please answer this question.');
  });
});
