import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  ACCOUNT_TYPE_OPTIONS,
  BankAccountType,
  CHANNEL_TYPE_OPTIONS,
  DonationChannelAdmin,
  DonationChannelType,
  UpsertDonationChannelRequest
} from '../models/donations-admin.models';

@Component({
  selector: 'app-donation-channel-form',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card form-stack" (ngSubmit)="submit()">
      <div class="form-header">
        <h3>{{ editing() ? 'Editar canal de donación' : 'Nuevo canal de donación' }}</h3>
        <button type="button" class="btn btn-secondary btn-sm" (click)="cancelled.emit()">
          Cancelar
        </button>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="ch-type">Tipo de canal</label>
          <select id="ch-type" class="input" name="channelType" [ngModel]="channelType()" (ngModelChange)="channelType.set($event)">
            @for (opt of channelTypeOptions; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="ch-title">Título visible</label>
          <input id="ch-title" class="input" name="title" required maxlength="160"
            placeholder="Ej. Bancolombia — Cuenta de Ahorros"
            [ngModel]="title()" (ngModelChange)="title.set($event)" />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="ch-bank">Banco o entidad</label>
          <input id="ch-bank" class="input" name="bankName" maxlength="120"
            placeholder="Ej. Bancolombia"
            [ngModel]="bankName()" (ngModelChange)="bankName.set($event)" />
        </div>

        <div class="field">
          <label for="ch-acct-type">Tipo de cuenta</label>
          <select id="ch-acct-type" class="input" name="accountType" [ngModel]="accountType()" (ngModelChange)="accountType.set($event)">
            @for (opt of accountTypeOptions; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="ch-currency">Moneda (ISO)</label>
          <input id="ch-currency" class="input mono" name="currencyCode" maxlength="3"
            placeholder="COP"
            [ngModel]="currencyCode()" (ngModelChange)="currencyCode.set($event)" />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="ch-number">Número de cuenta / llave</label>
          <input id="ch-number" class="input mono" name="accountNumber" maxlength="80"
            placeholder="Ej. 123-456789-00"
            [ngModel]="accountNumber()" (ngModelChange)="accountNumber.set($event)" />
        </div>

        <div class="field">
          <label for="ch-holder">Titular de la cuenta</label>
          <input id="ch-holder" class="input" name="accountHolderName" maxlength="160"
            placeholder="Iglesia Bautista Soberano Señor"
            [ngModel]="accountHolderName()" (ngModelChange)="accountHolderName.set($event)" />
        </div>

        <div class="field">
          <label for="ch-doc">NIT / Documento</label>
          <input id="ch-doc" class="input mono" name="accountHolderDocument" maxlength="60"
            placeholder="Ej. NIT 900.000.000-0"
            [ngModel]="accountHolderDocument()" (ngModelChange)="accountHolderDocument.set($event)" />
        </div>
      </div>

      <div class="qr-upload-box">
        <div class="qr-upload-copy">
          <label for="ch-qr-file">Código QR bancario (PNG, JPG o WebP)</label>
          <input id="ch-qr-file" type="file" accept="image/png,image/jpeg,image/webp" (change)="onFileSelected($event)" />
          <div class="field">
            <label for="ch-qr-url">O URL de imagen QR</label>
            <input id="ch-qr-url" class="input" name="qrImageUrl" maxlength="1000"
              placeholder="/uploads/donations/..."
              [ngModel]="qrImageUrl()" (ngModelChange)="qrImageUrl.set($event)" />
          </div>
        </div>

        @if (qrImageUrl()) {
          <div class="qr-preview">
            <img [src]="qrImageUrl()" alt="Vista previa del código QR" width="128" height="128" />
          </div>
        }
      </div>

      <div class="field">
        <label for="ch-external">Enlace externo de pago (opcional)</label>
        <input id="ch-external" class="input" name="externalUrl" type="url" maxlength="1000"
          placeholder="https://..."
          [ngModel]="externalUrl()" (ngModelChange)="externalUrl.set($event)" />
      </div>

      <div class="field">
        <label for="ch-instructions">Instrucciones adicionales (opcional)</label>
        <textarea id="ch-instructions" class="input" name="instructions" rows="3" maxlength="1000"
          placeholder="Ej. Indica el destino de tu ofrenda en la referencia de la transferencia."
          [ngModel]="instructions()" (ngModelChange)="instructions.set($event)"></textarea>
      </div>

      <div class="flags-row">
        <label class="checkbox-row">
          <input type="checkbox" name="isPrimary" [ngModel]="isPrimary()" (ngModelChange)="isPrimary.set($event)" />
          <span>Marcar como cuenta principal</span>
        </label>

        <label class="checkbox-row">
          <input type="checkbox" name="isActive" [ngModel]="isActive()" (ngModelChange)="isActive.set($event)" />
          <span>Visible en /donaciones</span>
        </label>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" [disabled]="saving() || uploadingQr()">
          @if (saving()) {
            <app-loader size="xs" tone="inherit" />
          }
          <span>{{ editing() ? 'Guardar cambios' : 'Crear canal' }}</span>
        </button>
      </div>
    </form>
  `,
  styles: [`
    .form-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .form-header h3 {
      margin: 0;
    }

    .qr-upload-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }

    .qr-upload-copy {
      flex: 1;
      min-width: 240px;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .qr-preview {
      background-color: #ffffff;
      padding: var(--space-2);
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
    }

    .qr-preview img {
      display: block;
      width: 128px;
      height: 128px;
      object-fit: contain;
    }

    .flags-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-5);
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class DonationChannelFormComponent {
  readonly editing = input<DonationChannelAdmin | null>(null);
  readonly saving = input(false);
  readonly uploadingQr = input(false);
  readonly uploadedQrUrl = input<string | null>(null);

  readonly submitted = output<UpsertDonationChannelRequest>();
  readonly cancelled = output<void>();
  readonly qrFileSelected = output<File>();

  protected readonly channelTypeOptions = CHANNEL_TYPE_OPTIONS;
  protected readonly accountTypeOptions = ACCOUNT_TYPE_OPTIONS;

  protected readonly channelType = signal<DonationChannelType>('BankTransfer');
  protected readonly title = signal('');
  protected readonly bankName = signal('');
  protected readonly accountType = signal<BankAccountType>('Savings');
  protected readonly accountNumber = signal('');
  protected readonly accountHolderName = signal('Iglesia Bautista Soberano Señor');
  protected readonly accountHolderDocument = signal('');
  protected readonly currencyCode = signal('COP');
  protected readonly qrImageUrl = signal('');
  protected readonly externalUrl = signal('');
  protected readonly instructions = signal('');
  protected readonly isPrimary = signal(true);
  protected readonly isActive = signal(true);

  constructor() {
    effect(() => {
      const current = this.editing();
      if (current) {
        this.channelType.set(current.channelType);
        this.title.set(current.title);
        this.bankName.set(current.bankName);
        this.accountType.set(current.accountType);
        this.accountNumber.set(current.accountNumber);
        this.accountHolderName.set(current.accountHolderName);
        this.accountHolderDocument.set(current.accountHolderDocument);
        this.currencyCode.set(current.currencyCode);
        this.qrImageUrl.set(current.qrImageUrl ?? '');
        this.externalUrl.set(current.externalUrl ?? '');
        this.instructions.set(current.instructions);
        this.isPrimary.set(current.isPrimary);
        this.isActive.set(current.isActive);
      }
    });

    effect(() => {
      const uploaded = this.uploadedQrUrl();
      if (uploaded) {
        this.qrImageUrl.set(uploaded);
      }
    });
  }

  protected onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (file) {
      this.qrFileSelected.emit(file);
    }
  }

  protected submit(): void {
    this.submitted.emit({
      channelType: this.channelType(),
      title: this.title().trim(),
      bankName: this.bankName().trim(),
      accountType: this.accountType(),
      accountNumber: this.accountNumber().trim(),
      accountHolderName: this.accountHolderName().trim(),
      accountHolderDocument: this.accountHolderDocument().trim(),
      currencyCode: this.currencyCode().trim().toUpperCase() || 'COP',
      qrImageUrl: this.qrImageUrl().trim() || null,
      externalUrl: this.externalUrl().trim() || null,
      instructions: this.instructions().trim(),
      isPrimary: this.isPrimary(),
      isActive: this.isActive(),
      displayOrder: this.editing()?.displayOrder ?? null
    });
  }
}
