import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { DonationFaqAdmin, UpsertDonationFaqRequest } from '../models/donations-admin.models';

@Component({
  selector: 'app-donation-faq-form',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card form-stack" (ngSubmit)="submit()">
      <div class="form-header">
        <h3>{{ editing() ? 'Editar pregunta frecuente' : 'Nueva pregunta frecuente' }}</h3>
        <button type="button" class="btn btn-secondary btn-sm" (click)="cancelled.emit()">
          Cancelar
        </button>
      </div>

      <div class="field">
        <label for="faq-question">Pregunta</label>
        <input id="faq-question" class="input" name="question" required maxlength="240"
          placeholder="Ej. ¿Cómo solicito un certificado de donación?"
          [ngModel]="question()" (ngModelChange)="question.set($event)" />
      </div>

      <div class="field">
        <label for="faq-answer">Respuesta</label>
        <textarea id="faq-answer" class="input" name="answer" rows="4" required maxlength="2000"
          placeholder="Respuesta clara y transparente para los donantes."
          [ngModel]="answer()" (ngModelChange)="answer.set($event)"></textarea>
      </div>

      <label class="checkbox-row">
        <input type="checkbox" name="isActive" [ngModel]="isActive()" (ngModelChange)="isActive.set($event)" />
        <span>Visible en /donaciones</span>
      </label>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" [disabled]="saving()">
          @if (saving()) {
            <app-loader size="xs" tone="inherit" />
          }
          <span>{{ editing() ? 'Guardar cambios' : 'Crear pregunta' }}</span>
        </button>
      </div>
    </form>
  `,
  styles: [`
    .form-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    .form-header h3 { margin: 0; }
    .form-actions { display: flex; justify-content: flex-end; }
  `]
})
export class DonationFaqFormComponent {
  readonly editing = input<DonationFaqAdmin | null>(null);
  readonly saving = input(false);

  readonly submitted = output<UpsertDonationFaqRequest>();
  readonly cancelled = output<void>();

  protected readonly question = signal('');
  protected readonly answer = signal('');
  protected readonly isActive = signal(true);

  constructor() {
    effect(() => {
      const current = this.editing();
      if (current) {
        this.question.set(current.question);
        this.answer.set(current.answer);
        this.isActive.set(current.isActive);
      }
    });
  }

  protected submit(): void {
    this.submitted.emit({
      question: this.question().trim(),
      answer: this.answer().trim(),
      isActive: this.isActive(),
      displayOrder: this.editing()?.displayOrder ?? null
    });
  }
}
