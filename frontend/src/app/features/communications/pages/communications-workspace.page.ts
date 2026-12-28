import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { CoordinationBoardComponent } from '../components/coordination-board.component';
import { FeaturedQuotesPanelComponent } from '../components/featured-quotes-panel.component';
import { CommunicationsStateService } from '../services/communications-state.service';

type CommunicationsTab = 'board' | 'quotes';

@Component({
  selector: 'app-communications-workspace-page',
  standalone: true,
  imports: [
    PageHeaderComponent,
    ErrorBannerComponent,
    CoordinationBoardComponent,
    FeaturedQuotesPanelComponent
  ],
  providers: [CommunicationsStateService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Ministerio de Comunicaciones"
      subtitle="Proyectos, coordinación del equipo y frase destacada de la portada.">
      <button type="button" class="btn btn-secondary" (click)="state.refreshWorkspace()">Actualizar</button>
    </app-page-header>

    <div class="tabs" role="tablist" aria-label="Secciones de Comunicaciones">
      <button
        type="button"
        role="tab"
        class="tab"
        [class.active]="activeTab() === 'board'"
        [attr.aria-selected]="activeTab() === 'board'"
        (click)="activeTab.set('board')">
        Tablero de coordinación
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        [class.active]="activeTab() === 'quotes'"
        [attr.aria-selected]="activeTab() === 'quotes'"
        (click)="activeTab.set('quotes')">
        Frase destacada de portada
      </button>
    </div>

    <app-error-banner [message]="state.error()" />

    @if (state.loading()) {
      <div class="card" role="status">Cargando espacio de trabajo...</div>
    } @else if (activeTab() === 'board') {
      <app-coordination-board
        [tasks]="state.tasks()"
        [projectId]="state.selectedProjectId()"
        (createTask)="state.createTask($event)"
        (moveTask)="state.updateTaskStatus($event.taskId, $event.status)" />
    } @else {
      <app-featured-quotes-panel
        [quotes]="state.featuredQuotes()"
        [saving]="state.savingQuote()"
        (createQuote)="state.createFeaturedQuote($event)"
        (updateQuote)="state.updateFeaturedQuote($event.id, $event.request)"
        (activateQuote)="state.activateFeaturedQuote($event)"
        (deleteQuote)="state.deleteFeaturedQuote($event)" />
    }
  `
})
export class CommunicationsWorkspacePageComponent implements OnInit {
  private readonly authService = inject(AuthService);
  protected readonly state = inject(CommunicationsStateService);
  protected readonly activeTab = signal<CommunicationsTab>('board');

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.loadWorkspace(ministryId);
    }
  }
}
