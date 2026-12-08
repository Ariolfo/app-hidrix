import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { AdminUserCreatePage } from './admin-user-create.page';
import { AdminUsersPage } from './admin-users.page';
import { FarmerUsersPage } from './farmer-users.page';
import { HomeRefreshModule } from '../../Shared/Components/home-refresh/home-refresh.module';

const routes: Routes = [
  { path: '', component: AdminUsersPage },
  { path: 'new', component: AdminUserCreatePage },
  { path: 'farmers', component: FarmerUsersPage },
  { path: ':id/edit', component: AdminUserCreatePage },
];

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    HomeRefreshModule,
    RouterModule.forChild(routes),
  ],
  declarations: [AdminUsersPage, AdminUserCreatePage, FarmerUsersPage],
})
export class AdminUsersPageModule {}
