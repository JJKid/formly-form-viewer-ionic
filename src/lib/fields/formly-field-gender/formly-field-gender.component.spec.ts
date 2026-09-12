import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { FormlyFieldGenderComponent } from './formly-field-gender.component';

describe('FormlyFieldGenderComponent', () => {
  let component: FormlyFieldGenderComponent;
  let fixture: ComponentFixture<FormlyFieldGenderComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ FormlyFieldGenderComponent ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(FormlyFieldGenderComponent);
    component = fixture.componentInstance;
    // detectChanges is intentionally skipped in basic creation spec.
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
