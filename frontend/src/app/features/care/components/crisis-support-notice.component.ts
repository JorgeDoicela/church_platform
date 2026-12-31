import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-crisis-support-notice',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="crisis-notice" role="note" aria-label="Aviso de atención de emergencias médicas">
      <div class="crisis-notice-body">
        <p class="eyebrow crisis-eyebrow">Atención inmediata y emergencias</p>
        <p class="crisis-text">
          {{ leadText() }}
          Este formulario ofrece acompañamiento pastoral y oración, pero <strong>no reemplaza atención médica ni de emergencia en tiempo real</strong>.
          Si estás en peligro inmediato o necesitas apoyo psicológico de urgencia en Ecuador, comunícate de inmediato con:
        </p>
        <div class="crisis-lines">
          <a class="crisis-link" href="tel:911">ECU 911 — Emergencias (24/7)</a>
          <a class="crisis-link" href="tel:171">MSP Línea 171, opción 6 — Apoyo psicológico gratuito</a>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .crisis-notice {
      background-color: var(--surface-card);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-lg);
      padding: var(--space-5) var(--space-6);
    }

    .crisis-notice-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .crisis-eyebrow {
      color: var(--accent-primary);
      margin: 0;
    }

    .crisis-text {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.65;
      font-size: 0.94rem;
    }

    .crisis-text strong {
      color: var(--text-primary);
    }

    .crisis-lines {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding-top: var(--space-1);
    }

    .crisis-link {
      display: inline-flex;
      align-items: center;
      font-family: var(--font-heading);
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--accent-primary);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .crisis-link:hover {
      color: var(--accent-primary-hover);
    }
  `]
})
export class CrisisSupportNoticeComponent {
  readonly leadText = input<string>('Tu vida tiene un valor inmenso y no tienes que atravesar una crisis solo.');
}
