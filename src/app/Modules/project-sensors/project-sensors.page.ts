import { Component } from '@angular/core';
import { MenuController, NavController, ToastController, ViewWillEnter } from '@ionic/angular';

import {
  Project,
  ProjectStation,
  ProjectStationGroup,
} from '../../Shared/Models/assignment';
import { ProjectService } from '../../Shared/Services/project.service';

interface ProjectBucket {
  projectId: number;
  projectName: string;
  stations: ProjectStation[];
}

interface CountryBucket {
  countryName: string;
  projects: ProjectBucket[];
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
  assignedByCountry: CountryBucket[] = [];
  unassignedByCountry: { countryName: string; stations: ProjectStation[] }[] = [];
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
      this.assignedByCountry = this.groupAssigned(overview.projects);
      this.unassignedByCountry = this.groupUnassigned(overview.unassigned);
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
        `${station.serial} asignado a ${this.selectedProject?.name ?? 'proyecto'}`,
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
      await this.toast(`${station.serial} retirado del proyecto`, 'success');
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo retirar', 'danger');
    }
  }

  private groupUnassigned(
    stations: ProjectStation[]
  ): { countryName: string; stations: ProjectStation[] }[] {
    const map = new Map<string, ProjectStation[]>();
    for (const station of stations) {
      const key = station.countryName || 'Sin país';
      const list = map.get(key) ?? [];
      list.push(station);
      map.set(key, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => this.byLabel(a, b))
      .map(([countryName, list]) => ({
        countryName,
        stations: list.sort(this.bySerial),
      }));
  }

  private groupAssigned(groups: ProjectStationGroup[]): CountryBucket[] {
    const byCountry = new Map<string, Map<number, ProjectBucket>>();
    for (const group of groups) {
      const country =
        group.countryName ||
        group.stations[0]?.countryName ||
        'Sin país';
      const projects = byCountry.get(country) ?? new Map<number, ProjectBucket>();
      const existing = projects.get(group.projectId);
      const stations = [...(existing?.stations ?? []), ...group.stations].sort(
        this.bySerial
      );
      projects.set(group.projectId, {
        projectId: group.projectId,
        projectName: group.projectName,
        stations,
      });
      byCountry.set(country, projects);
    }

    return [...byCountry.entries()]
      .sort(([a], [b]) => this.byLabel(a, b))
      .map(([countryName, projects]) => ({
        countryName,
        projects: [...projects.values()].sort((a, b) =>
          this.byLabel(a.projectName, b.projectName)
        ),
      }));
  }

  private byLabel(a: string, b: string): number {
    const rank = (value: string) => (value.startsWith('Sin ') ? 1 : 0);
    const order = rank(a) - rank(b);
    return order !== 0 ? order : a.localeCompare(b, 'es');
  }

  private bySerial = (a: ProjectStation, b: ProjectStation): number =>
    a.serial.localeCompare(b.serial, 'es');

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
