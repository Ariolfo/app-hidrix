import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import {
  AlertController,
  MenuController,
  NavController,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular';

import { Project } from '../../Shared/Models/assignment';
import { GeoCountry } from '../../Shared/Models/geo';
import { GeoService } from '../../Shared/Services/geo.service';
import { ProjectService } from '../../Shared/Services/project.service';

@Component({
  selector: 'app-projects',
  templateUrl: './projects.page.html',
  styleUrls: ['./projects.page.scss'],
  standalone: false,
})
export class ProjectsPage implements ViewWillEnter {
  loading = true;
  saving = false;
  error: string | null = null;
  projects: Project[] = [];
  countries: GeoCountry[] = [];
  editingId: number | null = null;

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    leaderName: ['', [Validators.required, Validators.maxLength(150)]],
    leaderEmail: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    countryId: [null as number | null, Validators.required],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly projectsApi: ProjectService,
    private readonly geo: GeoService,
    private readonly menuCtrl: MenuController,
    private readonly navCtrl: NavController,
    private readonly toastCtrl: ToastController,
    private readonly alertCtrl: AlertController
  ) {}

  get currentProjects(): Project[] {
    return this.projects.filter((p) => !p.deletedAt);
  }

  get deletedProjects(): Project[] {
    return this.projects.filter((p) => !!p.deletedAt);
  }

  get formTitle(): string {
    return this.editingId == null ? 'Nuevo proyecto' : 'Editar proyecto';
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
      const [projects, countries] = await Promise.all([
        this.projectsApi.list(true, true),
        this.geo.getCountries(),
      ]);
      this.projects = projects;
      this.countries = countries;
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudieron cargar los proyectos';
      await this.toast(this.error, 'danger');
    } finally {
      this.loading = false;
    }
  }

  startEdit(project: Project): void {
    this.editingId = project.id;
    this.form.setValue({
      name: project.name,
      leaderName: project.leaderName ?? '',
      leaderEmail: project.leaderEmail ?? '',
      countryId: project.countryId ?? null,
    });
  }

  cancelEdit(): void {
    this.editingId = null;
    this.form.reset({
      name: '',
      leaderName: '',
      leaderEmail: '',
      countryId: null,
    });
  }

  async save(): Promise<void> {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const v = this.form.getRawValue();
    const payload = {
      name: (v.name ?? '').trim(),
      leaderName: (v.leaderName ?? '').trim(),
      leaderEmail: (v.leaderEmail ?? '').trim(),
      countryId: Number(v.countryId),
    };
    try {
      if (this.editingId == null) {
        await this.projectsApi.create(payload);
        await this.toast('Proyecto creado', 'success');
      } else {
        await this.projectsApi.update(this.editingId, payload);
        await this.toast('Proyecto actualizado', 'success');
      }
      this.cancelEdit();
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo guardar', 'danger');
    } finally {
      this.saving = false;
    }
  }

  async confirmDelete(project: Project): Promise<void> {
    const stations = project.stationCount;
    const related =
      stations > 0
        ? `Tiene ${stations} estación${stations === 1 ? '' : 'es'} asignada${stations === 1 ? '' : 's'}. Esas asignaciones se conservan con el proyecto.`
        : 'No tiene estaciones asignadas.';
    const alert = await this.alertCtrl.create({
      header: 'Eliminar proyecto',
      message: `¿Está seguro de eliminar «${project.name}»? ${related} El proyecto permanece 30 días en la base de datos y puede recuperarlo. Después se elimina por completo.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            void this.deleteProject(project);
          },
        },
      ],
    });
    await alert.present();
  }

  async restore(project: Project): Promise<void> {
    try {
      await this.projectsApi.restore(project.id);
      await this.toast('Proyecto recuperado', 'success');
      if (this.editingId === project.id) {
        this.cancelEdit();
      }
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo recuperar', 'danger');
    }
  }

  purgeLabel(project: Project): string {
    if (!project.purgeAt) {
      return 'Se elimina en 30 días';
    }
    const when = new Date(project.purgeAt);
    const days = Math.max(0, Math.ceil((when.getTime() - Date.now()) / 86_400_000));
    const date = when.toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const kept = project.retainedStationCount ?? 0;
    const stations =
      kept > 0 ? `${kept} estación${kept === 1 ? '' : 'es'} guardada${kept === 1 ? '' : 's'} · ` : '';
    return `${stations}Se elimina el ${date} (${days} día${days === 1 ? '' : 's'})`;
  }

  async toggleActive(project: Project): Promise<void> {
    try {
      await this.projectsApi.setActive(project.id, !project.active);
      await this.toast(project.active ? 'Proyecto inactivado' : 'Proyecto activado', 'success');
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo cambiar el estado', 'danger');
    }
  }

  private async deleteProject(project: Project): Promise<void> {
    try {
      await this.projectsApi.remove(project.id);
      await this.toast('Proyecto eliminado. Puede recuperarlo durante 30 días.', 'success');
      if (this.editingId === project.id) {
        this.cancelEdit();
      }
      await this.load();
    } catch (e) {
      await this.toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'danger');
    }
  }

  private async toast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2600,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
