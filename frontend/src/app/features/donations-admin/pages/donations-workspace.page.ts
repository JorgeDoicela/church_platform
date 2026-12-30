import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/rbac/permission.service';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { DonationChannelFormComponent } from '../components/donation-channel-form.component';
import { DonationFaqFormComponent } from '../components/donation-faq-form.component';
import { DonationFundFormComponent } from '../components/donation-fund-form.component';
import {
  DonationChannelAdmin,
  DonationFaqAdmin,
  DonationFundAdmin,
  UpsertDonationChannelRequest,
  UpsertDonationFaqRequest,
  UpsertDonationFundRequest
} from '../models/donations-admin.models';
import { DonationsAdminApiService } from '../services/donations-admin-api.service';

type WorkspaceTab = 'channels' | 'funds' | 'faqs';

@Component({
  selector: 'app-donations-workspace-page',
  standalone: true,
  imports: [
    RouterLink,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    LoaderComponent,
    DonationChannelFormComponent,
    DonationFundFormComponent,
    DonationFaqFormComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="TESORERÍA"
      title="Tesorería y Donaciones"
      subtitle="Administra los canales oficiales de transferencia bancaria, códigos QR, fondos de ofrenda y preguntas frecuentes visibles en /donaciones.">
      <a class="btn btn-secondary btn-sm" routerLink="/donaciones" target="_blank" rel="noopener noreferrer">
        Ver página pública
      </a>
      <button type="button" class="btn btn-secondary btn-sm" (click)="refresh()">Actualizar</button>
    </app-page-header>

    <app-error-banner [message]="error()" />

    @if (notice()) {
      <div class="notice-banner" role="status">{{ notice() }}</div>
    }

    @if (loading()) {
      <app-loader mode="block" size="md" label="Cargando configuración de Tesorería..." />
    } @else if (!hasMinistry()) {
      <app-empty-state
        title="Ministerio de Tesorería no asignado"
        description="Tu perfil actual no tiene asignado el ministerio de Tesorería. Si acabas de recibir el permiso, actualiza tu sesión o solicita la asignación al administrador.">
        <button type="button" class="btn btn-primary btn-sm" (click)="syncProfileAndLoad()">
          Verificar permisos nuevamente
        </button>
      </app-empty-state>
    } @else {
      <div class="tabs" role="tablist" aria-label="Secciones de donaciones">
        <button type="button" class="tab" role="tab" [attr.aria-selected]="activeTab() === 'channels'"
          [class.active]="activeTab() === 'channels'" (click)="switchTab('channels')">
          Canales y QR ({{ channels().length }})
        </button>
        <button type="button" class="tab" role="tab" [attr.aria-selected]="activeTab() === 'funds'"
          [class.active]="activeTab() === 'funds'" (click)="switchTab('funds')">
          Fondos de Ofrenda ({{ funds().length }})
        </button>
        <button type="button" class="tab" role="tab" [attr.aria-selected]="activeTab() === 'faqs'"
          [class.active]="activeTab() === 'faqs'" (click)="switchTab('faqs')">
          Preguntas Frecuentes ({{ faqs().length }})
        </button>
      </div>

      @switch (activeTab()) {
        @case ('channels') {
          <div class="stack">
            @if (canManage() && !channelFormOpen()) {
              <div>
                <button type="button" class="btn btn-primary" (click)="openChannelForm(null)">
                  Nuevo canal bancario / QR
                </button>
              </div>
            }

            @if (channelFormOpen()) {
              <app-donation-channel-form
                [editing]="editingChannel()"
                [saving]="saving()"
                [uploadingQr]="uploadingQr()"
                [uploadedQrUrl]="uploadedQrUrl()"
                (qrFileSelected)="uploadQr($event)"
                (submitted)="saveChannel($event)"
                (cancelled)="closeForms()" />
            }

            @if (channels().length === 0) {
              <app-empty-state
                title="Sin canales configurados"
                description="Agrega la cuenta bancaria oficial y su código QR para que los miembros puedan donar desde /donaciones." />
            } @else {
              <div class="stack-sm">
                @for (ch of channels(); track ch.id) {
                  <article class="list-row item-row">
                    <div class="item-info">
                      <div class="item-kicker font-heading">
                        <span class="status-text" [class.is-active]="ch.isActive">{{ ch.isActive ? 'Activo' : 'Oculto' }}</span>
                        @if (ch.isPrimary) {
                          <span class="kicker-sep" aria-hidden="true">&middot;</span>
                          <span class="kicker-gold">Principal</span>
                        }
                        @if (ch.qrImageUrl) {
                          <span class="kicker-sep" aria-hidden="true">&middot;</span>
                          <span class="kicker-info">Con QR</span>
                        }
                      </div>
                      <strong class="item-title">{{ ch.title }}</strong>
                      <span class="text-muted mono item-sub">{{ ch.bankName }} &middot; {{ ch.accountNumber }} ({{ ch.currencyCode }})</span>
                    </div>

                    <div class="item-actions">
                      @if (canManage()) {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="openChannelForm(ch)">Editar</button>
                        <button type="button" class="btn btn-secondary btn-sm" (click)="toggleChannel(ch)">
                          {{ ch.isActive ? 'Ocultar' : 'Activar' }}
                        </button>
                      }
                      @if (canDelete()) {
                        <button type="button" class="btn btn-sm btn-danger-subtle" (click)="deleteChannel(ch)">Eliminar</button>
                      }
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        }

        @case ('funds') {
          <div class="stack">
            @if (canManage() && !fundFormOpen()) {
              <div>
                <button type="button" class="btn btn-primary" (click)="openFundForm(null)">
                  Nuevo fondo de ofrenda
                </button>
              </div>
            }

            @if (fundFormOpen()) {
              <app-donation-fund-form
                [editing]="editingFund()"
                [saving]="saving()"
                (submitted)="saveFund($event)"
                (cancelled)="closeForms()" />
            }

            @if (funds().length === 0) {
              <app-empty-state
                title="Sin fondos de ofrenda"
                description="Define los destinos de ofrenda (Diezmos, Misiones, Obra Social) y su concepto sugerido de transferencia." />
            } @else {
              <div class="stack-sm">
                @for (fund of funds(); track fund.id) {
                  <article class="list-row item-row">
                    <div class="item-info">
                      <div class="item-kicker font-heading">
                        <span class="status-text" [class.is-active]="fund.isActive">{{ fund.isActive ? 'Activo' : 'Oculto' }}</span>
                        @if (fund.suggestedConcept) {
                          <span class="kicker-sep" aria-hidden="true">&middot;</span>
                          <span class="kicker-gold mono">Ref: {{ fund.suggestedConcept }}</span>
                        }
                      </div>
                      <strong class="item-title">{{ fund.name }}</strong>
                      <span class="text-muted item-sub">{{ fund.description }}</span>
                    </div>

                    <div class="item-actions">
                      @if (canManage()) {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="openFundForm(fund)">Editar</button>
                        <button type="button" class="btn btn-secondary btn-sm" (click)="toggleFund(fund)">
                          {{ fund.isActive ? 'Ocultar' : 'Activar' }}
                        </button>
                      }
                      @if (canDelete()) {
                        <button type="button" class="btn btn-sm btn-danger-subtle" (click)="deleteFund(fund)">Eliminar</button>
                      }
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        }

        @case ('faqs') {
          <div class="stack">
            @if (canManage() && !faqFormOpen()) {
              <div>
                <button type="button" class="btn btn-primary" (click)="openFaqForm(null)">
                  Nueva pregunta frecuente
                </button>
              </div>
            }

            @if (faqFormOpen()) {
              <app-donation-faq-form
                [editing]="editingFaq()"
                [saving]="saving()"
                (submitted)="saveFaq($event)"
                (cancelled)="closeForms()" />
            }

            @if (faqs().length === 0) {
              <app-empty-state
                title="Sin preguntas frecuentes"
                description="Agrega respuestas sobre certificados, transparencia financiera y cómo reportar transferencias." />
            } @else {
              <div class="stack-sm">
                @for (faq of faqs(); track faq.id) {
                  <article class="list-row item-row">
                    <div class="item-info">
                      <div class="item-kicker font-heading">
                        <span class="status-text" [class.is-active]="faq.isActive">{{ faq.isActive ? 'Activa' : 'Oculta' }}</span>
                      </div>
                      <strong class="item-title">{{ faq.question }}</strong>
                      <span class="text-muted item-sub">{{ faq.answer }}</span>
                    </div>

                    <div class="item-actions">
                      @if (canManage()) {
                        <button type="button" class="btn btn-secondary btn-sm" (click)="openFaqForm(faq)">Editar</button>
                        <button type="button" class="btn btn-secondary btn-sm" (click)="toggleFaq(faq)">
                          {{ faq.isActive ? 'Ocultar' : 'Activar' }}
                        </button>
                      }
                      @if (canDelete()) {
                        <button type="button" class="btn btn-sm btn-danger-subtle" (click)="deleteFaq(faq)">Eliminar</button>
                      }
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        }
      }
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; }
    .item-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }
    .item-info { display: flex; flex-direction: column; gap: 0.28rem; min-width: 0; flex: 1; }
    .item-kicker {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
    }
    .status-text { color: var(--text-secondary); }
    .status-text.is-active { color: var(--status-success-text); }
    .kicker-sep { color: var(--border-strong); }
    .kicker-gold { color: var(--accent-gold-text); }
    .kicker-info { color: var(--status-info-text); }
    .item-title { font-family: var(--font-heading); font-size: 1.02rem; color: var(--text-heading); }
    .item-sub { font-size: 0.86rem; line-height: 1.5; }
    .item-actions { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
  `]
})
export class DonationsWorkspacePageComponent implements OnInit {
  private readonly api = inject(DonationsAdminApiService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);

  private ministryId: string | null = null;

  protected readonly hasMinistry = signal(false);
  protected readonly activeTab = signal<WorkspaceTab>('channels');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly uploadingQr = signal(false);
  protected readonly uploadedQrUrl = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly channels = signal<readonly DonationChannelAdmin[]>([]);
  protected readonly funds = signal<readonly DonationFundAdmin[]>([]);
  protected readonly faqs = signal<readonly DonationFaqAdmin[]>([]);

  protected readonly channelFormOpen = signal(false);
  protected readonly editingChannel = signal<DonationChannelAdmin | null>(null);
  protected readonly fundFormOpen = signal(false);
  protected readonly editingFund = signal<DonationFundAdmin | null>(null);
  protected readonly faqFormOpen = signal(false);
  protected readonly editingFaq = signal<DonationFaqAdmin | null>(null);

  protected readonly canManage = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.donations.catalogManage)
  );

  protected readonly canDelete = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.donations.catalogDelete)
  );

  ngOnInit(): void {
    const existingId = this.authService.getMinistryIdByCode('treasury');
    if (existingId) {
      this.ministryId = existingId;
      this.hasMinistry.set(true);
      this.refresh();
      return;
    }

    this.syncProfileAndLoad();
  }

  protected syncProfileAndLoad(): void {
    this.loading.set(true);
    this.error.set(null);

    this.authService.refreshProfile().subscribe({
      next: () => {
        const refreshedId = this.authService.getMinistryIdByCode('treasury');
        if (refreshedId) {
          this.ministryId = refreshedId;
          this.hasMinistry.set(true);
          this.refresh();
        } else {
          this.ministryId = null;
          this.hasMinistry.set(false);
          this.loading.set(false);
        }
      },
      error: () => {
        this.ministryId = null;
        this.hasMinistry.set(false);
        this.loading.set(false);
      }
    });
  }

  protected switchTab(tab: WorkspaceTab): void {
    this.activeTab.set(tab);
    this.closeForms();
  }

  protected refresh(): void {
    if (!this.ministryId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      channels: this.api.listChannels(this.ministryId),
      funds: this.api.listFunds(this.ministryId),
      faqs: this.api.listFaqs(this.ministryId)
    }).subscribe({
      next: (res) => {
        this.channels.set(res.channels);
        this.funds.set(res.funds);
        this.faqs.set(res.faqs);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message || 'No se pudo cargar la información de Tesorería.');
        this.loading.set(false);
      }
    });
  }

  protected closeForms(): void {
    this.channelFormOpen.set(false);
    this.editingChannel.set(null);
    this.uploadedQrUrl.set(null);
    this.fundFormOpen.set(false);
    this.editingFund.set(null);
    this.faqFormOpen.set(false);
    this.editingFaq.set(null);
  }

  protected openChannelForm(channel: DonationChannelAdmin | null): void {
    this.closeForms();
    this.editingChannel.set(channel);
    this.channelFormOpen.set(true);
  }

  protected openFundForm(fund: DonationFundAdmin | null): void {
    this.closeForms();
    this.editingFund.set(fund);
    this.fundFormOpen.set(true);
  }

  protected openFaqForm(faq: DonationFaqAdmin | null): void {
    this.closeForms();
    this.editingFaq.set(faq);
    this.faqFormOpen.set(true);
  }

  protected uploadQr(file: File): void {
    if (!this.ministryId) {
      return;
    }
    this.uploadingQr.set(true);
    this.error.set(null);

    this.api.uploadQrImage(this.ministryId, file).subscribe({
      next: (res) => {
        this.uploadedQrUrl.set(res.url);
        this.uploadingQr.set(false);
        this.showNotice('Imagen QR cargada correctamente.');
      },
      error: (err: Error) => {
        this.error.set(err.message || 'No se pudo subir la imagen QR.');
        this.uploadingQr.set(false);
      }
    });
  }

  protected saveChannel(payload: UpsertDonationChannelRequest): void {
    if (!this.ministryId) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const current = this.editingChannel();
    const request$ = current
      ? this.api.updateChannel(this.ministryId, current.id, payload)
      : this.api.createChannel(this.ministryId, payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForms();
        this.showNotice(current ? 'Canal actualizado.' : 'Canal creado.');
        this.refresh();
      },
      error: (err: Error) => {
        this.error.set(err.message || 'No se pudo guardar el canal.');
        this.saving.set(false);
      }
    });
  }

  protected toggleChannel(channel: DonationChannelAdmin): void {
    if (!this.ministryId) {
      return;
    }
    this.api.toggleChannelActive(this.ministryId, channel.id, !channel.isActive).subscribe({
      next: () => this.refresh(),
      error: (err: Error) => this.error.set(err.message || 'No se pudo cambiar el estado del canal.')
    });
  }

  protected deleteChannel(channel: DonationChannelAdmin): void {
    if (!this.ministryId || !window.confirm(`¿Eliminar el canal "${channel.title}"?`)) {
      return;
    }
    this.api.deleteChannel(this.ministryId, channel.id).subscribe({
      next: () => {
        this.showNotice('Canal eliminado.');
        this.refresh();
      },
      error: (err: Error) => this.error.set(err.message || 'No se pudo eliminar el canal.')
    });
  }

  protected saveFund(payload: UpsertDonationFundRequest): void {
    if (!this.ministryId) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const current = this.editingFund();
    const request$ = current
      ? this.api.updateFund(this.ministryId, current.id, payload)
      : this.api.createFund(this.ministryId, payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForms();
        this.showNotice(current ? 'Fondo actualizado.' : 'Fondo creado.');
        this.refresh();
      },
      error: (err: Error) => {
        this.error.set(err.message || 'No se pudo guardar el fondo.');
        this.saving.set(false);
      }
    });
  }

  protected toggleFund(fund: DonationFundAdmin): void {
    if (!this.ministryId) {
      return;
    }
    this.api.toggleFundActive(this.ministryId, fund.id, !fund.isActive).subscribe({
      next: () => this.refresh(),
      error: (err: Error) => this.error.set(err.message || 'No se pudo cambiar el estado del fondo.')
    });
  }

  protected deleteFund(fund: DonationFundAdmin): void {
    if (!this.ministryId || !window.confirm(`¿Eliminar el fondo "${fund.name}"?`)) {
      return;
    }
    this.api.deleteFund(this.ministryId, fund.id).subscribe({
      next: () => {
        this.showNotice('Fondo eliminado.');
        this.refresh();
      },
      error: (err: Error) => this.error.set(err.message || 'No se pudo eliminar el fondo.')
    });
  }

  protected saveFaq(payload: UpsertDonationFaqRequest): void {
    if (!this.ministryId) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const current = this.editingFaq();
    const request$ = current
      ? this.api.updateFaq(this.ministryId, current.id, payload)
      : this.api.createFaq(this.ministryId, payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeForms();
        this.showNotice(current ? 'Pregunta actualizada.' : 'Pregunta creada.');
        this.refresh();
      },
      error: (err: Error) => {
        this.error.set(err.message || 'No se pudo guardar la pregunta.');
        this.saving.set(false);
      }
    });
  }

  protected toggleFaq(faq: DonationFaqAdmin): void {
    if (!this.ministryId) {
      return;
    }
    this.api.toggleFaqActive(this.ministryId, faq.id, !faq.isActive).subscribe({
      next: () => this.refresh(),
      error: (err: Error) => this.error.set(err.message || 'No se pudo cambiar el estado de la pregunta.')
    });
  }

  protected deleteFaq(faq: DonationFaqAdmin): void {
    if (!this.ministryId || !window.confirm(`¿Eliminar la pregunta "${faq.question}"?`)) {
      return;
    }
    this.api.deleteFaq(this.ministryId, faq.id).subscribe({
      next: () => {
        this.showNotice('Pregunta eliminada.');
        this.refresh();
      },
      error: (err: Error) => this.error.set(err.message || 'No se pudo eliminar la pregunta.')
    });
  }

  private showNotice(message: string): void {
    this.notice.set(message);
    setTimeout(() => {
      if (this.notice() === message) {
        this.notice.set(null);
      }
    }, 3200);
  }
}
