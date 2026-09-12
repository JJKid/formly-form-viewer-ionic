import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PanelWrapperComponent } from './panel-wrapper.component';

@NgModule({
  imports: [CommonModule],
  declarations: [PanelWrapperComponent],
  exports: [PanelWrapperComponent],
})
export class PanelWrapperModule {}
