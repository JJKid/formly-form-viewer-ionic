import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormlyModule } from '@ngx-formly/core';
import { PanelWrapperComponent } from './panel-wrapper.component';

@NgModule({
  imports: [CommonModule, FormlyModule],
  declarations: [PanelWrapperComponent],
  exports: [PanelWrapperComponent],
})
export class PanelWrapperModule {}
