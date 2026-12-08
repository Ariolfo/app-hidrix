import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { SensorDetailPage } from './sensor-detail.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [{ path: '', component: SensorDetailPage }];

@NgModule({
  imports: [CommonModule, IonicModule,
    HomeRefreshModule, RouterModule.forChild(routes)],
  declarations: [SensorDetailPage],
})
export class SensorDetailPageModule {}
