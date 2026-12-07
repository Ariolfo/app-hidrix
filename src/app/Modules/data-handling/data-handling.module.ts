import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';

import { PrivacyPolicyLinkModule } from '../../Shared/Components/privacy-policy-link/privacy-policy-link.module';
import { DataHandlingPage } from './data-handling.page';

const routes: Routes = [{ path: '', component: DataHandlingPage }];

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    PrivacyPolicyLinkModule,
    RouterModule.forChild(routes),
  ],
  declarations: [DataHandlingPage],
})
export class DataHandlingPageModule {}
