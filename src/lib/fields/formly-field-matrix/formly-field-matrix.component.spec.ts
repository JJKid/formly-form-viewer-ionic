import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';
import { FormControl } from '@angular/forms';

import { FormlyFieldMatrixComponent } from './formly-field-matrix.component';

describe('FormlyFieldMatrixComponent', () => {
  let component: FormlyFieldMatrixComponent;
  let fixture: ComponentFixture<FormlyFieldMatrixComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [FormlyFieldMatrixComponent],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(FormlyFieldMatrixComponent);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not turn an unanswered checkbox cell into a negative response', () => {
    const model: Record<string, unknown> = {};
    component.field = { key: 'Q01', model, formControl: new FormControl(null), props: {
      responseEncoding: { selectedValue: 'Y', unselectedValue: 'N' },
      matrix: { mode: 'multiple', rows: [{ code: 'R1', label: 'Row' }], columns: [{ code: 'C1', label: 'Column' }] },
    } } as any;
    component.ngOnInit();
    expect(model['Q01_R1_C1']).toBeUndefined();
    expect(component.formControl.value).toBeNull();
    component.selectMultiple('R1', 'C1', false);
    expect(component.formControl.value).toEqual({ R1: { C1: 'N' } });
    expect(model['Q01_R1_C1']).toBeUndefined();
  });

  it('keeps two scale labels separate even when their option code is identical', () => {
    component.field = { key: 'Q01', model: {}, formControl: new FormControl(null), props: { matrix: {
      mode: 'dual-single', rows: [{ code: 'R1', label: 'Row' }], columns: [
        { code: '0', label: 'Scale 1', options: [{ code: 'A1', label: 'First scale meaning' }] },
        { code: '1', label: 'Scale 2', options: [{ code: 'A1', label: 'Second scale meaning' }] },
      ],
    } } } as any;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('First scale meaning');
    expect(fixture.nativeElement.textContent).toContain('Second scale meaning');
    component.selectScaleOption('R1', '0', 'A1');
    expect(component.formControl.value).toEqual({ R1: { '0': 'A1' } });
    component.selectScaleOption('R1', '1', 'A1');
    component.selectScaleOption('R1', '0', '');
    expect(component.formControl.value).toEqual({ R1: { '0': '', '1': 'A1' } });
    expect(fixture.nativeElement.querySelectorAll('select').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('input[type=radio]').length).toBe(4);
  });

  it('preserves an explicitly empty cell over a stale flat alias', () => {
    const model: Record<string, unknown> = { Q_R_C: 7 };
    component.field = { key: 'Q', model, formControl: new FormControl({ R: { C: null } }), props: {
      matrix: { mode: 'number', rows: [{ code: 'R', label: 'Row' }], columns: [{ code: 'C', label: 'Column' }] },
    } } as never;
    component.ngOnInit();
    expect(component.formControl.value).toEqual({ R: { C: null } });
    expect(model['Q_R_C']).toBeUndefined();
  });
});
