import { Component, OnInit } from '@angular/core';
import { MenuController, NavController } from '@ionic/angular';

import {
  AdminUsersService,
  FarmerDirectory,
} from '../../Shared/Services/admin-users.service';

@Component({
  selector: 'app-farmer-users',
  templateUrl: './farmer-users.page.html',
  styleUrls: ['./farmer-users.page.scss'],
  standalone: false,
})
export class FarmerUsersPage implements OnInit {
  loading = true;
  error: string | null = null;
  directory: FarmerDirectory | null = null;

  constructor(
    private readonly adminUsers: AdminUsersService,
    private readonly menuCtrl: MenuController,
    private readonly navCtrl: NavController
  ) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      this.directory = await this.adminUsers.farmers();
    } catch (e) {
      this.error =
        e instanceof Error ? e.message : 'No se pudo cargar el directorio.';
    } finally {
      this.loading = false;
    }
  }

  openMenu(): void {
    void this.menuCtrl.open('main-menu');
  }

  goHome(): void {
    void this.navCtrl.navigateRoot('/map');
  }
}
