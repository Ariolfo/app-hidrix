import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { PrivacyPolicyLinkModule } from '../../Shared/Components/privacy-policy-link/privacy-policy-link.module';
import { RegisterPage } from './register.page';

const routes: Routes = [{ path: '', component: RegisterPage }];

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    PrivacyPolicyLinkModule,
    RouterModule.forChild(routes),
  ],
  declarations: [RegisterPage],
})
export class RegisterPageModule {}
