import { Component, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Geolocation } from '@capacitor/geolocation';
import { ToastController } from '@ionic/angular';

import { ProjectOption } from '../../Shared/Models/assignment';
import { GeoCity, GeoCountry, GeoDepartment, GeoPlaceSuggestion } from '../../Shared/Models/geo';
import { AuthService } from '../../Shared/Services/auth.service';
import { GeoService } from '../../Shared/Services/geo.service';
import { LEGAL_URLS, openExternal } from '../../Shared/legal';
import { ProjectService } from '../../Shared/Services/project.service';

function samePassword(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('passwordConfirm')?.value;
  if (!password || !confirm) {
    return null;
  }
  return password === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false,
})
export class RegisterPage implements OnInit {
  form: FormGroup;
  countries: GeoCountry[] = [];
  departments: GeoDepartment[] = [];
  cities: GeoCity[] = [];
  projects: ProjectOption[] = [];
  catalogLoading = true;
  catalogError: string | null = null;
  submitting = false;
  showPassword = false;
  showConfirmPassword = false;
  private geoLock = 0;
  private loadedCountryId: number | null = null;
  private loadedDepartmentId: number | null = null;
  private lastAutoUser = '';
  private suggestTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly fb: FormBuilder,
    private readonly geo: GeoService,
    private readonly projectsApi: ProjectService,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly toastCtrl: ToastController
  ) {
    this.form = this.fb.group(
      {
        name: ['', [Validators.required, Validators.minLength(2)]],
        countryId: [null as number | null, Validators.required],
        departmentId: [null as number | null, Validators.required],
        cityId: [null as number | null, Validators.required],
        projectId: [null as number | null, Validators.required],
        email: ['', [Validators.required, Validators.email]],
        userName: [
          '',
          [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-z0-9]+$/)],
        ],
        password: ['', [Validators.required, Validators.minLength(8)]],
        passwordConfirm: ['', [Validators.required]],
        dataHandlingAccepted: [false, Validators.requiredTrue],
      },
      { validators: samePassword }
    );
  }

  openPrivacy(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    openExternal(LEGAL_URLS.privacy);
  }

  async ngOnInit(): Promise<void> {
    await this.loadCountries();
  }

  async loadCountries(): Promise<void> {
    this.catalogLoading = true;
    this.catalogError = null;
    try {
      this.countries = await this.geo.getCountries();
      const place = await this.detectPlace();
      const country =
        this.countries.find((c) => c.id === place?.countryId) ??
        this.countryFromClock() ??
        this.countries.find((c) => this.fold(c.name).includes('colombia'));
      if (country) {
        await this.applyLocation(country.id, place);
      }
    } catch (e) {
      this.catalogError =
        e instanceof Error
          ? e.message
          : 'No pudimos cargar el catálogo geográfico.';
    } finally {
      this.catalogLoading = false;
    }
  }

  onNameInput(): void {
    if (this.suggestTimer) {
      clearTimeout(this.suggestTimer);
    }
    this.suggestTimer = setTimeout(() => void this.refreshUserName(), 400);
  }

  async onCountryChange(paisId: number | null): Promise<void> {
    if (this.geoLock > 0 || paisId === this.loadedCountryId) {
      return;
    }
    await this.applyLocation(paisId, null);
  }

  async onDepartmentChange(depoId: number | null): Promise<void> {
    if (this.geoLock > 0 || depoId === this.loadedDepartmentId) {
      return;
    }
    this.loadedDepartmentId = depoId;
    await this.loadCities(depoId, null);
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.hasError('passwordMismatch')) {
        await this.showToast('Las contraseñas no coinciden.');
        return;
      }
      if (this.form.get('dataHandlingAccepted')?.invalid) {
        await this.showToast(
          'Debes autorizar el tratamiento de datos para continuar.'
        );
        return;
      }
      if (this.form.get('userName')?.invalid) {
        await this.showToast(
          'El usuario se arma con letras y números, sin espacios.'
        );
        return;
      }
      await this.showToast('Completa todos los campos correctamente.');
      return;
    }

    const country = this.countries.find((c) => c.id === this.form.value.countryId);
    const department = this.departments.find(
      (d) => d.id === this.form.value.departmentId
    );
    const city = this.cities.find((c) => c.id === this.form.value.cityId);
    if (!country || !department || !city) {
      await this.showToast('Selecciona país, departamento y municipio válidos.');
      return;
    }

    this.submitting = true;
    try {
      const auth = await this.auth.register({
        email: this.form.value.email as string,
        password: this.form.value.password as string,
        name: this.form.value.name as string,
        userName: this.form.value.userName as string,
        country: country.name,
        department: department.name,
        city: city.name,
        projectId: Number(this.form.value.projectId),
      });
      if (auth.emailConfirmationRequired) {
        await this.showToast(
          'Registro recibido. Confirme su correo electrónico antes de iniciar sesión.',
          'success'
        );
        await this.router.navigateByUrl('/login', { replaceUrl: true });
        return;
      }
      await this.router.navigateByUrl('/map', { replaceUrl: true });
    } catch (e) {
      await this.showToast(
        e instanceof Error ? e.message : 'No se pudo completar el registro'
      );
    } finally {
      this.submitting = false;
    }
  }

  goToLogin(): void {
    this.router.navigateByUrl('/login');
  }

  private async detectPlace(): Promise<GeoPlaceSuggestion | null> {
    try {
      const perm = await Geolocation.checkPermissions();
      if (perm.location === 'denied') {
        return null;
      }
      const pos = await Geolocation.getCurrentPosition({
        timeout: 6000,
        enableHighAccuracy: false,
      });
      return await this.geo.suggestPlace(pos.coords.latitude, pos.coords.longitude);
    } catch {
      return null;
    }
  }

  private async applyLocation(
    paisId: number | null,
    place: GeoPlaceSuggestion | null
  ): Promise<void> {
    this.geoLock++;
    try {
      this.departments = [];
      this.cities = [];
      this.projects = [];
      this.form.patchValue({
        countryId: paisId,
        departmentId: null,
        cityId: null,
        projectId: null,
      });
      if (paisId == null) {
        this.loadedCountryId = null;
        this.loadedDepartmentId = null;
        return;
      }

      const country = this.countries.find((c) => c.id === paisId);
      await this.loadProjects(paisId, country?.name ?? place?.countryName ?? '');
      this.departments = await this.geo.getDepartments(paisId);
      const departmentId = this.departments.some((d) => d.id === place?.departmentId)
        ? place?.departmentId ?? null
        : null;
      this.form.patchValue({ departmentId });
      await this.loadCities(departmentId, place?.cityId ?? null);
      this.loadedCountryId = paisId;
      this.loadedDepartmentId = departmentId;
    } catch (e) {
      await this.showToast(
        e instanceof Error ? e.message : 'Error al cargar departamentos'
      );
    } finally {
      this.geoLock--;
    }
  }

  private async loadCities(
    depoId: number | null,
    preferredCityId: number | null
  ): Promise<void> {
    this.cities = [];
    this.form.patchValue({ cityId: null });
    if (depoId == null) {
      return;
    }
    try {
      this.cities = await this.geo.getCities(depoId);
      const cityId = this.cities.some((c) => c.id === preferredCityId)
        ? preferredCityId
        : null;
      this.form.patchValue({ cityId });
    } catch (e) {
      await this.showToast(
        e instanceof Error ? e.message : 'Error al cargar municipios'
      );
    }
  }

  private async loadProjects(countryId: number, countryName: string): Promise<void> {
    try {
      this.projects = await this.projectsApi.listOpen(countryId);
      const fonta = this.projects.find((p) =>
        this.isFontaForCountry(p.name, countryName)
      );
      this.form.patchValue({
        projectId: fonta?.id ?? (this.projects.length === 1 ? this.projects[0].id : null),
      });
    } catch (e) {
      this.projects = [];
      await this.showToast(
        e instanceof Error ? e.message : 'No se pudieron cargar los proyectos'
      );
    }
  }

  private async refreshUserName(): Promise<void> {
    const name = String(this.form.value.name ?? '').trim();
    const current = String(this.form.value.userName ?? '').trim();
    if (current && current !== this.lastAutoUser) {
      return;
    }
    if (name.split(/\s+/).length < 2) {
      return;
    }
    try {
      const suggested = await this.auth.suggestUserName(name);
      if (!suggested) {
        return;
      }
      const latest = String(this.form.value.userName ?? '').trim();
      if (latest && latest !== this.lastAutoUser) {
        return;
      }
      this.lastAutoUser = suggested;
      this.form.patchValue({ userName: suggested });
    } catch {
      const local = this.localUserName(name);
      if (local && (!current || current === this.lastAutoUser)) {
        this.lastAutoUser = local;
        this.form.patchValue({ userName: local });
      }
    }
  }

  private localUserName(fullName: string): string {
    const parts = fullName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/\s+/)
      .map((part) => part.replace(/[^a-z0-9]/g, ''))
      .filter(Boolean);
    if (parts.length < 2 || !parts[1]) {
      return '';
    }
    return `${parts[0]}${parts[1][0]}`;
  }

  private countryFromClock(): GeoCountry | undefined {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const needle = zone.includes('Guayaquil')
      ? 'ecuador'
      : zone.includes('Tegucigalpa')
        ? 'honduras'
        : zone.includes('Bogota')
          ? 'colombia'
          : '';
    if (!needle) {
      return undefined;
    }
    return this.countries.find((c) => this.fold(c.name).includes(needle));
  }

  private isFontaForCountry(projectName: string, countryName: string): boolean {
    const name = this.fold(projectName);
    const country = this.fold(countryName);
    return name.includes('fonta') && name.includes('4') && country.length > 0 && name.includes(country);
  }

  private fold(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  private async showToast(
    message: string,
    color: 'danger' | 'success' = 'danger'
  ): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3200,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
