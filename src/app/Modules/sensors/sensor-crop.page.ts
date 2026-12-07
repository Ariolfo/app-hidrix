import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NavController, ToastController } from '@ionic/angular';

import { AssignableStation, FarmerUser } from '../../Shared/Models/assignment';
import { Crop } from '../../Shared/Models/catalog';
import { CropService } from '../../Shared/Services/crop.service';
import { FarmerStationService } from '../../Shared/Services/farmer-station.service';

@Component({
  selector: 'app-sensor-crop',
  templateUrl: './sensor-crop.page.html',
  styleUrls: ['./sensor-crop.page.scss'],
  standalone: false,
})
export class SensorCropPage implements OnInit {
  farmers: FarmerUser[] = [];
  sensors: AssignableStation[] = [];
  crops: Crop[] = [];
  saving = false;
  loading = false;
  selectedSensor: AssignableStation | null = null;
  unrestricted = true;
  countryNames: string[] = [];
  networkNames: string[] = [];

  readonly form = this.fb.group({
    farmerId: ['', Validators.required],
    serial: ['', Validators.required],
    cropId: [null as number | null],
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly farmerStations: FarmerStationService,
    private readonly cropService: CropService,
    private readonly router: Router,
    private readonly navCtrl: NavController,
    private readonly toastCtrl: ToastController
  ) {}

  get pageTitle(): string {
    return 'Asignar estación a agricultor';
  }

  get scopeHint(): string | null {
    if (this.unrestricted) {
      return null;
    }
    const countries = this.countryNames.length
      ? this.countryNames.join(', ')
      : 'su país';
    if (!this.networkNames.length) {
      return 'Su proyecto aún no tiene estaciones en una red. Asigne estaciones al proyecto para poder elegirlas aquí.';
    }
    return `Solo agricultores de ${countries} y estaciones de ${this.networkNames.join(', ')}.`;
  }

  get needsCrop(): boolean {
    if (!this.selectedSensor) {
      return false;
    }
    return !this.selectedSensor.cropName;
  }

  ngOnInit(): void {
    void this.loadOptions();
    this.form.controls.serial.valueChanges.subscribe((serial) => {
      this.selectedSensor =
        this.sensors.find((s) => s.serial === serial) ?? null;
      this.syncCropValidator();
      if (this.needsCrop) {
        this.form.patchValue({ cropId: null });
      }
    });
  }

  async goHome(): Promise<void> {
    await this.navCtrl.navigateRoot('/map');
  }

  goToList(): void {
    void this.router.navigateByUrl('/sensors');
  }

  async submit(): Promise<void> {
    this.syncCropValidator();
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      if (this.needsCrop && !this.form.value.cropId) {
        await this.toast(
          'Esta estación no trae cultivo de Visualiti. Seleccione un cultivo.',
          'danger'
        );
      }
      return;
    }

    this.saving = true;
    const v = this.form.getRawValue();
    try {
      await this.farmerStations.assign({
        farmerId: v.farmerId ?? '',
        serial: (v.serial ?? '').trim().toUpperCase(),
        cropId: this.needsCrop
          ? v.cropId != null
            ? Number(v.cropId)
            : null
          : v.cropId != null
            ? Number(v.cropId)
            : null,
      });
      await this.toast('Estación asignada al agricultor', 'success');
      await this.router.navigateByUrl('/sensors', { replaceUrl: true });
    } catch (e) {
      await this.toast(
        e instanceof Error ? e.message : 'No se pudo asignar',
        'danger'
      );
    } finally {
      this.saving = false;
    }
  }

  private async loadOptions(): Promise<void> {
    this.loading = true;
    try {
      const [options, crops] = await Promise.all([
        this.farmerStations.options(),
        this.cropService.list(),
      ]);
      this.farmers = options.farmers.filter((f) => f.active);
      this.sensors = options.stations;
      this.crops = crops;
      this.unrestricted = options.unrestricted;
      this.countryNames = options.countryNames ?? [];
      this.networkNames = options.networkNames ?? [];
    } catch (e) {
      await this.toast(
        e instanceof Error ? e.message : 'No se pudieron cargar opciones',
        'danger'
      );
    } finally {
      this.loading = false;
    }
  }

  private syncCropValidator(): void {
    const ctrl = this.form.controls.cropId;
    if (this.needsCrop) {
      ctrl.setValidators([Validators.required]);
    } else {
      ctrl.clearValidators();
    }
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  private async toast(
    message: string,
    color: 'success' | 'danger'
  ): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2800,
      color,
      position: 'bottom',
    });
    await toast.present();
  }
}
