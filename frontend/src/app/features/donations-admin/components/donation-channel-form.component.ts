import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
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
            placeholder="Ej. Banco Pichincha — Deuna!"
            [ngModel]="title()" (ngModelChange)="title.set($event)" />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="ch-bank">Banco o entidad</label>
          <input id="ch-bank" class="input" name="bankName" maxlength="120"
            placeholder="Ej. Banco Pichincha"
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
            placeholder="USD"
            [ngModel]="currencyCode()" (ngModelChange)="currencyCode.set($event)" />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="ch-number">Número de cuenta (opcional si subes QR)</label>
          <input id="ch-number" class="input mono" name="accountNumber" maxlength="80"
            placeholder="Dejar vacío para modo solo QR"
            [ngModel]="accountNumber()" (ngModelChange)="accountNumber.set($event)" />
        </div>

        <div class="field">
          <label for="ch-holder">Titular de la cuenta (opcional)</label>
          <input id="ch-holder" class="input" name="accountHolderName" maxlength="160"
            placeholder="Omitir en cuentas temporales de persona natural"
            [ngModel]="accountHolderName()" (ngModelChange)="accountHolderName.set($event)" />
        </div>

        <div class="field">
          <label for="ch-doc">RUC / Cédula (opcional)</label>
          <input id="ch-doc" class="input mono" name="accountHolderDocument" maxlength="60"
            placeholder="Publicar solo RUC jurídico"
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

        @if (previewImageSrc()) {
          <div class="qr-preview">
            <img [src]="previewImageSrc()" alt="Vista previa del código QR" width="128" height="128" />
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

      <fieldset class="visibility-fieldset">
        <legend class="visibility-legend">Metadatos visibles en /donaciones</legend>
        <p class="visibility-hint">Activa únicamente los datos complementarios que desees mostrar junto al título.</p>
        <div class="flags-row">
          <label class="checkbox-row">
            <input type="checkbox" name="showChannelType" [ngModel]="showChannelType()" (ngModelChange)="showChannelType.set($event)" />
            <span>Mostrar tipo de canal</span>
          </label>

          <label class="checkbox-row">
            <input type="checkbox" name="showPrimaryBadge" [ngModel]="showPrimaryBadge()" (ngModelChange)="showPrimaryBadge.set($event)" />
            <span>Mostrar etiqueta «Cuenta principal»</span>
          </label>

          <label class="checkbox-row">
            <input type="checkbox" name="showBankName" [ngModel]="showBankName()" (ngModelChange)="showBankName.set($event)" />
            <span>Mostrar nombre del banco</span>
          </label>

          <label class="checkbox-row">
            <input type="checkbox" name="showAccountType" [ngModel]="showAccountType()" (ngModelChange)="showAccountType.set($event)" />
            <span>Mostrar tipo de cuenta</span>
          </label>

          <label class="checkbox-row">
            <input type="checkbox" name="showCurrency" [ngModel]="showCurrency()" (ngModelChange)="showCurrency.set($event)" />
            <span>Mostrar moneda</span>
          </label>
        </div>
      </fieldset>

      <div class="flags-row">
        <label class="checkbox-row">
          <input type="checkbox" name="isPrimary" [ngModel]="isPrimary()" (ngModelChange)="isPrimary.set($event)" />
          <span>Cuenta principal (orden prioritario)</span>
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

    .visibility-fieldset {
      margin: 0;
      padding: var(--space-4);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .visibility-legend {
      padding: 0 var(--space-2);
      font-family: var(--font-heading);
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text-heading);
    }

    .visibility-hint {
      margin: 0;
      font-size: 0.84rem;
      color: var(--text-secondary);
    }

    .flags-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-4) var(--space-5);
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class DonationChannelFormComponent {
  private readonly destroyRef = inject(DestroyRef);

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
  protected readonly accountHolderName = signal('');
  protected readonly accountHolderDocument = signal('');
  protected readonly currencyCode = signal('USD');
  protected readonly qrImageUrl = signal('');
  protected readonly qrPreviewUrl = signal<string | null>(null);
  protected readonly localPreviewObjectUrl = signal<string | null>(null);
  protected readonly externalUrl = signal('');
  protected readonly instructions = signal('');
  protected readonly isPrimary = signal(true);
  protected readonly isActive = signal(true);
  protected readonly showChannelType = signal(false);
  protected readonly showPrimaryBadge = signal(false);
  protected readonly showBankName = signal(false);
  protected readonly showAccountType = signal(false);
  protected readonly showCurrency = signal(false);

  protected readonly previewImageSrc = computed(() => {
    const localUrl = this.localPreviewObjectUrl();
    if (localUrl) {
      return localUrl;
    }

    const signed = this.qrPreviewUrl();
    if (signed) {
      return resolveSignedApiUrl(signed);
    }

    const raw = this.qrImageUrl().trim();
    if (!raw || raw.startsWith('/images/uploads/donations/')) {
      return null;
    }

    return raw;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      const currentObjUrl = this.localPreviewObjectUrl();
      if (currentObjUrl) {
        URL.revokeObjectURL(currentObjUrl);
      }
    });

    effect(() => {
      const current = this.editing();
      const previousObjUrl = this.localPreviewObjectUrl();
      if (previousObjUrl) {
        URL.revokeObjectURL(previousObjUrl);
        this.localPreviewObjectUrl.set(null);
      }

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
        this.qrPreviewUrl.set(current.qrPreviewUrl ?? null);
        this.externalUrl.set(current.externalUrl ?? '');
        this.instructions.set(current.instructions);
        this.isPrimary.set(current.isPrimary);
        this.isActive.set(current.isActive);
        this.showChannelType.set(Boolean(current.publicVisibility?.showChannelType));
        this.showPrimaryBadge.set(Boolean(current.publicVisibility?.showPrimaryBadge));
        this.showBankName.set(Boolean(current.publicVisibility?.showBankName));
        this.showAccountType.set(Boolean(current.publicVisibility?.showAccountType));
        this.showCurrency.set(Boolean(current.publicVisibility?.showCurrency));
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
      const previous = this.localPreviewObjectUrl();
      if (previous) {
        URL.revokeObjectURL(previous);
      }
      this.localPreviewObjectUrl.set(URL.createObjectURL(file));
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
      currencyCode: this.currencyCode().trim().toUpperCase() || 'USD',
      qrImageUrl: this.qrImageUrl().trim() || null,
      externalUrl: this.externalUrl().trim() || null,
      instructions: this.instructions().trim(),
      isPrimary: this.isPrimary(),
      isActive: this.isActive(),
      displayOrder: this.editing()?.displayOrder ?? null,
      publicVisibility: {
        showChannelType: this.showChannelType(),
        showPrimaryBadge: this.showPrimaryBadge(),
        showBankName: this.showBankName(),
        showAccountType: this.showAccountType(),
        showCurrency: this.showCurrency()
      }
    });
  }
}

function resolveSignedApiUrl(path: string): string {
  if (!path.startsWith('/api/')) {
    return path;
  }

  try {
    const origin = new URL(environment.apiBaseUrl).origin;
    return `${origin}${path}`;
  } catch {
    return path;
  }
}
