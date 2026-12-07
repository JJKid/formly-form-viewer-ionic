import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormControl, FormGroup } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { defineCustomElements } from '@ionic/core/loader';
import { FormlyModule } from '@ngx-formly/core';
import { FormlyIonicModule } from '@ngx-formly/ionic';
import { DragDropModule } from '@angular/cdk/drag-drop';

import { FormlyFieldRankingComponent } from './formly-field-ranking.component';

describe('FormlyFieldRankingComponent', () => {
  let component: FormlyFieldRankingComponent;
  let fixture: ComponentFixture<FormlyFieldRankingComponent>;

  beforeAll(async () => {
    // Register custom elements without warming a button: rendering must also work cold.
    await defineCustomElements(window);
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FormlyFieldRankingComponent],
      imports: [IonicModule.forRoot({ animated: false }), DragDropModule, ReactiveFormsModule, FormlyModule.forRoot(), FormlyIonicModule],
    }).compileComponents();

    fixture = TestBed.createComponent(FormlyFieldRankingComponent);
    component = fixture.componentInstance;
    const formControl = new FormControl([]);
    component.field = {
      key: 'Q_RANK',
      formControl,
      model: {},
      form: new FormGroup({
        Q_RANK: formControl,
      }),
      props: {
        rankingAvailableLabel: 'Opciones del catálogo',
        rankingSelectedLabel: 'Orden elegido',
        options: [
          { code: 'SQ001', value: 'SQ001', label: 'First' },
          { code: 'SQ002', value: 'SQ002', label: 'Second' },
          { code: 'SQ003', value: 'SQ003', label: 'Third' },
        ],
      },
    } as any;
  });

  it('keeps the ranking unanswered until a person chooses options', () => {
    component.ngOnInit();

    expect(component.formControl.value).toEqual([]);
    component.addOption(component.availableOptions[1]);
    expect(component.formControl.value).toEqual(['SQ002']);
    component.removeOption(0);
    expect(component.formControl.value).toEqual([]);
  });

  it('should move options using button actions', () => {
    component.formControl.setValue(['SQ001', 'SQ002', 'SQ003']);
    component.ngOnInit();

    component.moveDown(0);

    expect(component.formControl.value).toEqual(['SQ002', 'SQ001', 'SQ003']);
  });

  it('should render ranking options without depending on the component context in trackBy', async () => {
    component.formControl.setValue(['SQ001', 'SQ002', 'SQ003']);
    expect(() => fixture.detectChanges()).not.toThrow();
    // Let Ionic finish hydrating its elements before TestBed removes the fixture.
    await fixture.whenStable();
    const headings = [...fixture.nativeElement.querySelectorAll('h3')].map(heading => heading.textContent.trim());
    expect(headings).toEqual(['Opciones del catálogo', 'Orden elegido']);

    const renderedOptions = fixture.nativeElement.querySelectorAll('.formly-ranking-item');
    expect(renderedOptions.length).toBe(3);
  });
});
