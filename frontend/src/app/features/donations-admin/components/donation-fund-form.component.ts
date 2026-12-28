import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { DonationFundAdmin, UpsertDonationFundRequest } from '../models/donations-admin.models';

@Component({
  selector: 'app-donation-fund-form',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card form-stack" (ngSubmit)="submit()">
      <div class="form-header">
        <h3>{{ editing() ? 'Editar fondo de ofrenda' : 'Nuevo fondo de ofrenda' }}</h3>
        <button type="button" class="btn btn-secondary btn-sm" (click)="cancelled.emit()">
          Cancelar
        </button>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="fund-name">Nombre del fondo</label>
          <input id="fund-name" class="input" name="name" required maxlength="140"
            placeholder="Ej. Diezmos y Ofrendas Generales"
            [ngModel]="name()" (ngModelChange)="name.set($event)" />
        </div>

        <div class="field">
          <label for="fund-concept">Concepto sugerido en transferencia</label>
          <input id="fund-concept" class="input mono" name="suggestedConcept" maxlength="80"
            placeholder="Ej. DIEZMO"
            [ngModel]="suggestedConcept()" (ngModelChange)="suggestedConcept.set($event)" />
        </div>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="fund-scripture">Cita bíblica (opcional)</label>
          <input id="fund-scripture" class="input" name="scriptureReference" maxlength="120"
            placeholder="Ej. 2 Corintios 9:7"
            [ngModel]="scriptureReference()" (ngModelChange)="scriptureReference.set($event)" />
        </div>

        <div class="field">
          <label for="fund-slug">Slug (opcional, se genera automático)</label>
          <input id="fund-slug" class="input mono" name="slug" maxlength="100"
            placeholder="diezmos-y-ofrendas"
            [ngModel]="slug()" (ngModelChange)="slug.set($event)" />
        </div>
      </div>

      <div class="field">
        <label for="fund-desc">Descripción</label>
        <textarea id="fund-desc" class="input" name="description" rows="3" required maxlength="1000"
          placeholder="Explica con claridad cómo se destina este fondo."
          [ngModel]="description()" (ngModelChange)="description.set($event)"></textarea>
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
          <span>{{ editing() ? 'Guardar cambios' : 'Crear fondo' }}</span>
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
export class DonationFundFormComponent {
  readonly editing = input<DonationFundAdmin | null>(null);
  readonly saving = input(false);

  readonly submitted = output<UpsertDonationFundRequest>();
  readonly cancelled = output<void>();

  protected readonly name = signal('');
  protected readonly slug = signal('');
  protected readonly description = signal('');
  protected readonly scriptureReference = signal('');
  protected readonly suggestedConcept = signal('');
  protected readonly isActive = signal(true);

  constructor() {
    effect(() => {
      const current = this.editing();
      if (current) {
        this.name.set(current.name);
        this.slug.set(current.slug);
        this.description.set(current.description);
        this.scriptureReference.set(current.scriptureReference);
        this.suggestedConcept.set(current.suggestedConcept);
        this.isActive.set(current.isActive);
      }
    });
  }

  protected submit(): void {
    this.submitted.emit({
      name: this.name().trim(),
      slug: this.slug().trim() || null,
      description: this.description().trim(),
      scriptureReference: this.scriptureReference().trim(),
      suggestedConcept: this.suggestedConcept().trim(),
      isActive: this.isActive(),
      displayOrder: this.editing()?.displayOrder ?? null
    });
  }
}
