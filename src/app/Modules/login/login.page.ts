import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';

import { AuthService } from '../../Shared/Services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {
  form: FormGroup;
  submitting = false;
  showPassword = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly toastCtrl: ToastController
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.maxLength(256), LoginPage.emailOrUserName]],
      password: ['', [Validators.required, Validators.minLength(1)]],
      dataHandlingAccepted: [false, Validators.requiredTrue],
    });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const emailCtrl = this.form.get('email');
      if (this.form.get('dataHandlingAccepted')?.invalid) {
        await this.showToast(
          'Debes autorizar el tratamiento de datos para continuar.'
        );
      } else if (emailCtrl?.hasError('required')) {
        await this.showToast('Ingrese su correo o usuario.');
      } else if (emailCtrl?.invalid) {
        await this.showToast(
          'Ingrese un correo válido o un usuario de letras y números.'
        );
      } else {
        await this.showToast('Complete correo o usuario y contraseña.');
      }
      return;
    }

    this.submitting = true;
    try {
      await this.auth.login({
        email: this.form.value.email as string,
        password: this.form.value.password as string,
      });
      await this.router.navigateByUrl('/map', { replaceUrl: true });
    } catch (e) {
      await this.showToast(
        e instanceof Error ? e.message : 'Correo, usuario o contraseña incorrectos'
      );
    } finally {
      this.submitting = false;
    }
  }

  goToRegister(): void {
    this.router.navigateByUrl('/register');
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3200,
      color: 'danger',
      position: 'bottom',
    });
    await toast.present();
  }

  private static emailOrUserName(control: AbstractControl): ValidationErrors | null {
    const value = String(control.value ?? '').trim();
    if (!value) {
      return null;
    }
    if (value.includes('@')) {
      return Validators.email(control);
    }
    return /^[a-z0-9]{3,32}$/i.test(value) ? null : { userName: true };
  }
}
