import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { MapPage } from './map.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [{ path: '', component: MapPage }];

@NgModule({
  imports: [CommonModule, IonicModule,
    HomeRefreshModule, RouterModule.forChild(routes)],
  declarations: [MapPage],
})
export class MapPageModule {}
