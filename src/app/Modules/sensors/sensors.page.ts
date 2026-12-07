import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  MenuController,
  NavController,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular';

import { FarmerStation, FarmerStationList } from '../../Shared/Models/assignment';
import { FarmerStationService } from '../../Shared/Services/farmer-station.service';

interface CountryGroup {
  countryName: string;
  networks: NetworkGroup[];
}

interface NetworkGroup {
  networkName: string;
  rows: FarmerStation[];
}

@Component({
  selector: 'app-sensors',
  templateUrl: './sensors.page.html',
  styleUrls: ['./sensors.page.scss'],
  standalone: false,
})
export class SensorsPage implements ViewWillEnter {
  loading = true;
  error: string | null = null;
  rows: FarmerStation[] = [];
  unrestricted = true;
  isLeader = false;
  countryNames: string[] = [];
  networkNames: string[] = [];

  constructor(
    private readonly farmerStations: FarmerStationService,
    private readonly menuCtrl: MenuController,
    private readonly navCtrl: NavController,
    private readonly router: Router,
    private readonly toastCtrl: ToastController,
    private readonly alertCtrl: AlertController
  ) {}

  get groups(): CountryGroup[] {
    const byCountry = new Map<string, Map<string, FarmerStation[]>>();
    for (const row of this.rows) {
      const country = row.countryName || 'Sin país';
      const network = row.networkName || 'Sin red';
      const networks = byCountry.get(country) ?? new Map<string, FarmerStation[]>();
      const list = networks.get(network) ?? [];
      list.push(row);
      networks.set(network, list);
      byCountry.set(country, networks);
    }
    return [...byCountry.entries()]
      .sort(([a], [b]) => this.byLabel(a, b))
      .map(([countryName, networks]) => ({
        countryName,
        networks: [...networks.entries()]
          .sort(([a], [b]) => this.byLabel(a, b))
          .map(([networkName, list]) => ({ networkName, rows: list })),
      }));
  }

  get scopeHint(): string | null {
    if (this.unrestricted || !this.isLeader) {
      return null;
    }
    const countries = this.countryNames.length
      ? this.countryNames.join(', ')
      : 'su país';
    if (!this.networkNames.length) {
      return `Puede ver las asignaciones de ${countries}. Su proyecto aún no tiene estaciones, así que todavía no hay una red para asignar.`;
    }
    return `Puede asignar agricultores de ${countries} solo en ${this.networkNames.join(', ')}.`;
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  async openMenu(): Promise<void> {
    await this.menuCtrl.open('main-menu');
  }

  async goHome(): Promise<void> {
    await this.navCtrl.navigateRoot('/map');
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const data: FarmerStationList = await this.farmerStations.list();
      this.rows = data.items;
      this.unrestricted = data.unrestricted;
      this.isLeader = data.isLeader;
      this.countryNames = data.countryNames ?? [];
      this.networkNames = data.networkNames ?? [];
    } catch (e) {
      this.error =
        e instanceof Error ? e.message : 'No se pudo cargar asignaciones';
      const toast = await this.toastCtrl.create({
        message: this.error,
        duration: 2500,
        color: 'danger',
      });
      await toast.present();
    } finally {
      this.loading = false;
    }
  }

  goCreate(): void {
    void this.router.navigateByUrl('/sensors/new');
  }

  async confirmRemove(row: FarmerStation): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Quitar asignación',
      message: `¿Quitar ${row.serial} de ${row.farmerName}?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Quitar',
          role: 'destructive',
          handler: () => {
            void this.remove(row.id);
          },
        },
      ],
    });
    await alert.present();
  }

  private byLabel(a: string, b: string): number {
    const rank = (value: string) => (value.startsWith('Sin ') ? 1 : 0);
    const order = rank(a) - rank(b);
    return order !== 0 ? order : a.localeCompare(b, 'es');
  }

  private async remove(id: number): Promise<void> {
    try {
      await this.farmerStations.unassign(id);
      await this.load();
    } catch (e) {
      const toast = await this.toastCtrl.create({
        message: e instanceof Error ? e.message : 'No se pudo quitar',
        duration: 2500,
        color: 'danger',
      });
      await toast.present();
    }
  }
}
