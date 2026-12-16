import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { NavigationEnd, Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  AlertController,
  LoadingController,
  MenuController,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  chevronBackOutline,
  chevronDownOutline,
  chevronForwardOutline,
  createOutline,
  documentTextOutline,
  downloadOutline,
  flaskOutline,
  folderOutline,
  helpCircleOutline,
  homeOutline,
  leafOutline,
  logOutOutline,
  mailOutline,
  mapOutline,
  menuOutline,
  shieldCheckmarkOutline,
  pauseCircleOutline,
  peopleOutline,
  personAddOutline,
  personRemoveOutline,
  playCircleOutline,
  radioOutline,
  refreshOutline,
  settingsOutline,
  trashOutline,
  waterOutline,
} from 'ionicons/icons';
import { filter, Subject, takeUntil } from 'rxjs';

import { environment } from '../environments/environment';
import { AuthService } from './Shared/Services/auth.service';
import { LEGAL_URLS, openExternal } from './Shared/legal';
import { FarmerStationService } from './Shared/Services/farmer-station.service';
import { OfflineSyncService } from './Shared/Services/offline-sync.service';

addIcons({
  'mail-outline': mailOutline,
  'person-remove-outline': personRemoveOutline,
  'shield-checkmark-outline': shieldCheckmarkOutline,
  'menu-outline': menuOutline,
  'home-outline': homeOutline,
  'refresh-outline': refreshOutline,
  'map-outline': mapOutline,
  'water-outline': waterOutline,
  'document-text-outline': documentTextOutline,
  'download-outline': downloadOutline,
  'log-out-outline': logOutOutline,
  'help-circle-outline': helpCircleOutline,
  'radio-outline': radioOutline,
  'leaf-outline': leafOutline,
  'add-outline': addOutline,
  'settings-outline': settingsOutline,
  'flask-outline': flaskOutline,
  'folder-outline': folderOutline,
  'people-outline': peopleOutline,
  'person-add-outline': personAddOutline,
  'trash-outline': trashOutline,
  'pause-circle-outline': pauseCircleOutline,
  'play-circle-outline': playCircleOutline,
  'create-outline': createOutline,
  'chevron-back-outline': chevronBackOutline,
  'chevron-down-outline': chevronDownOutline,
  'chevron-forward-outline': chevronForwardOutline,
});

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit, OnDestroy {
  readonly appPages = [
    { title: 'Mapa', url: '/map', icon: 'map-outline' },
    {
      title: 'Calculadora de riego',
      url: '/irrigation-calculator',
      icon: 'water-outline',
    },
    {
      title: 'Notas evento riego',
      url: '/irrigation-event-notes',
      icon: 'document-text-outline',
    },
    {
      title: 'Tratamiento de datos',
      url: '/manejo-datos',
      icon: 'shield-checkmark-outline',
    },
  ];

  /** Visible en el menú principal solo para administradores. */
  readonly adminAppPages = [
    {
      title: 'Descarga eventos riego',
      url: '/download-events',
      icon: 'download-outline',
    },
    {
      title: 'Método para CC',
      url: '/metodos-cc',
      icon: 'flask-outline',
    },
  ];

  readonly adminPages = [
    {
      title: 'Gestión proyectos',
      url: '/projects',
      icon: 'folder-outline',
    },
    { title: 'Cultivos', url: '/crops', icon: 'leaf-outline' },
    {
      title: 'Sensores proyecto',
      url: '/project-sensors',
      icon: 'settings-outline',
    },
    {
      title: 'Sensores · agricultor',
      url: '/sensors',
      icon: 'radio-outline',
    },
  ];

  readonly userPages = [
    { title: 'Crear admin', url: '/admin-users', icon: 'person-add-outline' },
    {
      title: 'Gestión usuarios agricultores',
      url: '/admin-users/farmers',
      icon: 'people-outline',
    },
  ];

  isAdmin = false;
  isProjectLeader = false;
  showBrandFooter =
    typeof location === 'undefined' ||
    (location.pathname !== '/' && location.pathname !== '/splash');
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly menuCtrl: MenuController,
    private readonly cdr: ChangeDetectorRef,
    private readonly swUpdate: SwUpdate,
    private readonly alertCtrl: AlertController,
    private readonly loadingCtrl: LoadingController,
    private readonly toastCtrl: ToastController,
    private readonly offlineSync: OfflineSyncService,
    private readonly farmerStations: FarmerStationService
  ) {}

  async ngOnInit(): Promise<void> {
    this.syncBrandFooter(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event) => {
        this.syncBrandFooter(event.urlAfterRedirects);
        this.cdr.markForCheck();
      });

    // Hidrata sesión y mantiene isAdmin al día tras login/logout.
    await this.auth.getUser();
    this.auth.user$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      this.isAdmin = !!user?.roles?.some((r) => r.toLowerCase() === 'admin');
      void this.refreshLeaderFlag(!!user);
      this.cdr.markForCheck();
    });

    this.watchPwaUpdates();
    await this.offlineSync.start();

    if (!Capacitor.isNativePlatform()) {
      return;
    }
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#ffffff' });
    } catch {
      // Emuladores sin plugin StatusBar: ignorar.
    }
  }

  private async refreshLeaderFlag(signedIn: boolean): Promise<void> {
    if (!signedIn || this.isAdmin) {
      this.isProjectLeader = false;
      this.cdr.markForCheck();
      return;
    }
    try {
      this.isProjectLeader = await this.farmerStations.canView();
    } catch {
      this.isProjectLeader = false;
    }
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private syncBrandFooter(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.showBrandFooter = path !== '/' && path !== '/splash';
  }

  async openPage(url: string): Promise<void> {
    await this.menuCtrl.close('main-menu');
    await this.router.navigateByUrl(url);
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.menuCtrl.close('main-menu');
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  openPrivacy(): void {
    openExternal(LEGAL_URLS.privacy);
  }

  openSupport(): void {
    openExternal(LEGAL_URLS.support);
  }

  /** Pide confirmación con contraseña y elimina la cuenta definitivamente. */
  async confirmDeleteAccount(): Promise<void> {
    await this.menuCtrl.close('main-menu');
    const alert = await this.alertCtrl.create({
      header: 'Eliminar mi cuenta',
      message:
        'Se borrarán de forma permanente tu cuenta, tus notas de riego y tus cálculos guardados. ' +
        'Esta acción no se puede deshacer. Escribe tu contraseña para confirmar.',
      inputs: [
        {
          name: 'password',
          type: 'password',
          placeholder: 'Contraseña',
          attributes: { autocomplete: 'current-password' },
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          cssClass: 'alert-button-danger',
          handler: (data: { password?: string }) => {
            const password = data?.password ?? '';
            if (!password) {
              void this.showToast('Escribe tu contraseña para confirmar.');
              return false;
            }
            void this.deleteAccount(password);
            return true;
          },
        },
      ],
    });
    await alert.present();
  }

  private async deleteAccount(password: string): Promise<void> {
    const loading = await this.loadingCtrl.create({ message: 'Eliminando cuenta…' });
    await loading.present();
    try {
      await this.auth.deleteAccount(password);
      await loading.dismiss();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
      await this.showToast('Tu cuenta y tus datos fueron eliminados.', 'success');
    } catch (e) {
      await loading.dismiss();
      await this.showToast(
        e instanceof Error ? e.message : 'No se pudo eliminar la cuenta. Intenta de nuevo.'
      );
    }
  }

  private async showToast(
    message: string,
    color: 'danger' | 'success' = 'danger'
  ): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      color,
      duration: 3500,
      position: 'bottom',
    });
    await toast.present();
  }

  /** Avisa cuando hay una nueva versión PWA lista para recargar. */
  private watchPwaUpdates(): void {
    if (
      !environment.production ||
      Capacitor.isNativePlatform() ||
      !this.swUpdate.isEnabled
    ) {
      return;
    }

    this.swUpdate.versionUpdates
      .pipe(
        filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        void this.promptPwaReload();
      });
  }

  private async promptPwaReload(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Actualización disponible',
      message: 'Hay una nueva versión de Reguemos. ¿Recargar ahora?',
      buttons: [
        { text: 'Después', role: 'cancel' },
        {
          text: 'Recargar',
          role: 'confirm',
          handler: () => {
            document.location.reload();
          },
        },
      ],
    });
    await alert.present();
  }
}
