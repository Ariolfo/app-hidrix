import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { SensorCropPage } from './sensor-crop.page';
import { SensorsPage } from './sensors.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [
  { path: '', component: SensorsPage },
  { path: 'new', component: SensorCropPage },
];

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    HomeRefreshModule,
    RouterModule.forChild(routes),
  ],
  declarations: [SensorsPage, SensorCropPage],
})
export class SensorsPageModule {}
