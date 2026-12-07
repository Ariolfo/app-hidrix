import { Component } from '@angular/core';
import { MenuController, NavController, ToastController, ViewWillEnter } from '@ionic/angular';

import {
  Project,
  ProjectStation,
  ProjectStationGroup,
} from '../../Shared/Models/assignment';
import { ProjectService } from '../../Shared/Services/project.service';

interface CountryBucket {
  countryName: string;
  stations: ProjectStation[];
}

@Component({
  selector: 'app-project-sensors',
  templateUrl: './project-sensors.page.html',
  styleUrls: ['./project-sensors.page.scss'],
  standalone: false,
})
export class ProjectSensorsPage implements ViewWillEnter {
  loading = true;
  error: string | null = null;

  projects: Project[] = [];
  groups: ProjectStationGroup[] = [];
  unassignedByCountry: CountryBucket[] = [];
  selectedProjectId: number | null = null;

  constructor(
    private readonly projectsApi: ProjectService,
    private readonly menuCtrl: MenuController,
    private readonly navCtrl: NavController,
    private readonly toastCtrl: ToastController
  ) {}

  get selectedProject(): Project | null {
    return this.projects.find((p) => p.id === this.selectedProjectId) ?? null;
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
      const [projects, overview] = await Promise.all([
        this.projectsApi.list(false),
        this.projectsApi.overview(),
      ]);
      this.projects = projects.filter((p) => p.active);
      this.groups = overview.projects.map((g) => ({
        ...g,
        stations: [...g.stations].sort(this.byCountryThenSerial),
      }));
      this.unassignedByCountry = this.groupByCountry(overview.unassigned);
      if (
        this.selectedProjectId == null ||
        !this.projects.some((p) => p.id === this.selectedProjectId)
      ) {
        this.selectedProjectId = this.projects[0]?.id ?? null;
      }
    } catch (e) {
      this.error =
        e instanceof Error ? e.message : 'No se pudo cargar sensores/proyecto';
      await this.toast(this.error, 'danger');
    } finally {
      this.loading = false;
    }
  }

  async assign(station: ProjectStation): Promise<void> {
    if (this.selectedProjectId == null) {
      await this.toast('Seleccione un proyecto', 'warning');
      return;
    }
    try {
      await this.projectsApi.assignStation(this.selectedProjectId, station.serial);
      await this.toast(
        `${station.serial} asignada a ${this.selectedProject?.name ?? 'proyecto'}`,
        'success'
      );
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo asignar', 'danger');
    }
  }

  async unassign(station: ProjectStation): Promise<void> {
    if (station.projectId == null) {
      return;
    }
    try {
      await this.projectsApi.unassignStation(station.projectId, station.serial);
      await this.toast(`${station.serial} retirada del proyecto`, 'success');
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo retirar', 'danger');
    }
  }

  stationsByCountry(stations: ProjectStation[]): CountryBucket[] {
    return this.groupByCountry(stations);
  }

  private groupByCountry(stations: ProjectStation[]): CountryBucket[] {
    const map = new Map<string, ProjectStation[]>();
    for (const station of stations) {
      const key = station.countryName || 'Sin país';
      const list = map.get(key) ?? [];
      list.push(station);
      map.set(key, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'es'))
      .map(([countryName, list]) => ({
        countryName,
        stations: list.sort(this.byCountryThenSerial),
      }));
  }

  private byCountryThenSerial = (a: ProjectStation, b: ProjectStation): number => {
    const country = (a.countryName || '').localeCompare(b.countryName || '', 'es');
    if (country !== 0) {
      return country;
    }
    return a.serial.localeCompare(b.serial, 'es');
  };

  private async toast(
    message: string,
    color: 'success' | 'danger' | 'warning'
  ): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2600,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
