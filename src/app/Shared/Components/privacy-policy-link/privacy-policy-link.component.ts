import { Component } from '@angular/core';

import { PRIVACY_POLICY_URL } from '../../Constants/privacy-policy';

/** Abre la política de AGROSAVIA sin marcar la casilla de autorización. */
@Component({
  selector: 'app-privacy-policy-link',
  template: `
    <a
      class="privacy-policy-link"
      [href]="url"
      target="_blank"
      rel="noopener noreferrer"
      (click)="open($event)"
      >Ver política</a
    >
  `,
  styles: [
    `
      .privacy-policy-link {
        color: var(--ion-color-primary, #1060c0);
        font-weight: 600;
        text-decoration: underline;
      }
    `,
  ],
  standalone: false,
})
export class PrivacyPolicyLinkComponent {
  readonly url = PRIVACY_POLICY_URL;

  open(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    window.open(this.url, '_blank', 'noopener,noreferrer');
  }
}
