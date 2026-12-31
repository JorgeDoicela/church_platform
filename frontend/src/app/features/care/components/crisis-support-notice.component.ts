import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-crisis-support-notice',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside
      class="crisis-notice"
      [class.with-top-divider]="showTopDivider()"
      role="note"
      aria-label="Aviso de atención de emergencias médicas">
      <span class="public-eyebrow">ATENCIÓN INMEDIATA Y EMERGENCIAS</span>
      <p class="crisis-text">
        {{ leadText() }}
        Este espacio ofrece acompañamiento pastoral y oración, pero
        <strong>no reemplaza atención médica ni de emergencia en tiempo real</strong>.
        Si estás en peligro inmediato o necesitas apoyo psicológico urgente en Ecuador, comunícate de inmediato con:
      </p>
      <div class="crisis-lines">
        <a class="crisis-link" href="tel:911">ECU 911 · Emergencias (24/7)</a>
        <a class="crisis-link" href="tel:171">MSP 171, opción 6 · Apoyo psicológico gratuito</a>
      </div>
    </aside>
  `,
  styles: [`
    :host {
      display: block;
    }

    .crisis-notice {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .crisis-notice.with-top-divider {
      padding-top: var(--space-5);
      border-top: 1px solid var(--border-subtle);
    }

    .crisis-text {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.68;
      font-size: 0.94rem;
    }

    .crisis-text strong {
      color: var(--text-heading);
      font-weight: 600;
    }

    .crisis-lines {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-5);
      padding-top: var(--space-1);
    }

    .crisis-link {
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--text-heading);
      text-decoration: underline;
      text-underline-offset: 4px;
      transition: color var(--transition-fast);
    }

    .crisis-link:hover {
      color: var(--accent-link);
    }
  `]
})
export class CrisisSupportNoticeComponent {
  readonly leadText = input<string>('Tu vida tiene un valor inmenso y no tienes que atravesar una crisis solo.');
  readonly showTopDivider = input<boolean>(true);
}
