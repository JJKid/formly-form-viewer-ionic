import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { FormlyFieldRepeatComponent } from './formly-field-repeat.component';

describe('FormlyFieldRepeatComponent', () => {
  let component: FormlyFieldRepeatComponent;
  let fixture: ComponentFixture<FormlyFieldRepeatComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ FormlyFieldRepeatComponent ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(FormlyFieldRepeatComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
