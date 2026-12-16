import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { DownloadEventsPage } from './download-events.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [{ path: '', component: DownloadEventsPage }];

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    HomeRefreshModule,
    RouterModule.forChild(routes),
  ],
  declarations: [DownloadEventsPage],
})
export class DownloadEventsPageModule {}
