import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { ProjectsPage } from './projects.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [{ path: '', component: ProjectsPage }];

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    HomeRefreshModule,
    RouterModule.forChild(routes),
  ],
  declarations: [ProjectsPage],
})
export class ProjectsPageModule {}
