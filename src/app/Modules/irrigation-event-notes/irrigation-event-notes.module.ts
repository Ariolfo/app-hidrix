import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { IrrigationEventNotesPage } from './irrigation-event-notes.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [{ path: '', component: IrrigationEventNotesPage }];

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    HomeRefreshModule,
    RouterModule.forChild(routes),
  ],
  declarations: [IrrigationEventNotesPage],
})
export class IrrigationEventNotesPageModule {}
