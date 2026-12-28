import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProblemDetailsError } from '../../../core/auth/auth.models';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  CreateFeaturedQuoteRequest,
  FeaturedQuoteItem,
  MediaProject,
  UpdateFeaturedQuoteRequest
} from '../models/communications.models';
import { CommunicationsApiService } from './communications-api.service';

@Injectable()
export class CommunicationsStateService {
  private readonly api = inject(CommunicationsApiService);

  private readonly _ministryId = signal<string | null>(null);
  private readonly _selectedProjectId = signal<string | null>(null);
  private readonly _projects = signal<MediaProject[]>([]);
  private readonly _tasks = signal<CoordinationTask[]>([]);
  private readonly _featuredQuotes = signal<FeaturedQuoteItem[]>([]);
  private readonly _loading = signal(false);
  private readonly _savingQuote = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly selectedProjectId = this._selectedProjectId.asReadonly();
  readonly projects = this._projects.asReadonly();
  readonly tasks = this._tasks.asReadonly();
  readonly featuredQuotes = this._featuredQuotes.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly savingQuote = this._savingQuote.asReadonly();
  readonly error = this._error.asReadonly();

  loadWorkspace(ministryId: string, projectId: string | null = null): void {
    this._ministryId.set(ministryId);
    this._selectedProjectId.set(projectId);
    this._loading.set(true);
    this._error.set(null);

    forkJoin({
      projects: this.api.listProjects(ministryId),
      tasks: this.api.listTasks(ministryId, projectId),
      quotes: this.api.listFeaturedQuotes(ministryId)
    }).subscribe({
      next: ({ projects, tasks, quotes }) => {
        this._projects.set(projects);
        this._tasks.set(tasks);
        this._featuredQuotes.set(quotes);
        this._loading.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo cargar el espacio de trabajo de comunicaciones.');
        this._loading.set(false);
      }
    });
  }

  refreshWorkspace(): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this.loadWorkspace(ministryId, this._selectedProjectId());
  }

  createTask(request: CreateCoordinationTaskRequest): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.createTask(ministryId, request).subscribe({
      next: (task) => this._tasks.update((list) => [task, ...list]),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  updateTaskStatus(taskId: string, status: CoordinationTaskStatus): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._error.set(null);
    this.api.updateTaskStatus(ministryId, taskId, status).subscribe({
      next: (updated) =>
        this._tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t))),
      error: (err: ProblemDetailsError) => this._error.set(err.detail)
    });
  }

  createFeaturedQuote(request: CreateFeaturedQuoteRequest): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._savingQuote.set(true);
    this._error.set(null);
    this.api.createFeaturedQuote(ministryId, request).subscribe({
      next: (created) => {
        this._featuredQuotes.update((list) => {
          const normalized = created.isActive
            ? list.map((q) => ({ ...q, isActive: false }))
            : list;
          return [created, ...normalized];
        });
        this._savingQuote.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo guardar la frase destacada.');
        this._savingQuote.set(false);
      }
    });
  }

  updateFeaturedQuote(quoteId: string, request: UpdateFeaturedQuoteRequest): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._savingQuote.set(true);
    this._error.set(null);
    this.api.updateFeaturedQuote(ministryId, quoteId, request).subscribe({
      next: (updated) => {
        this._featuredQuotes.update((list) =>
          list.map((q) => {
            if (q.id === updated.id) return updated;
            return updated.isActive ? { ...q, isActive: false } : q;
          })
        );
        this._savingQuote.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo actualizar la frase destacada.');
        this._savingQuote.set(false);
      }
    });
  }

  activateFeaturedQuote(quoteId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._savingQuote.set(true);
    this._error.set(null);
    this.api.activateFeaturedQuote(ministryId, quoteId).subscribe({
      next: (activated) => {
        this._featuredQuotes.update((list) =>
          list.map((q) => (q.id === activated.id ? activated : { ...q, isActive: false }))
        );
        this._savingQuote.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo activar la frase en la portada.');
        this._savingQuote.set(false);
      }
    });
  }

  deleteFeaturedQuote(quoteId: string): void {
    const ministryId = this._ministryId();
    if (!ministryId) return;

    this._savingQuote.set(true);
    this._error.set(null);
    this.api.deleteFeaturedQuote(ministryId, quoteId).subscribe({
      next: () => {
        this._featuredQuotes.update((list) => list.filter((q) => q.id !== quoteId));
        this._savingQuote.set(false);
      },
      error: (err: ProblemDetailsError) => {
        this._error.set(err.detail || 'No se pudo eliminar la frase.');
        this._savingQuote.set(false);
      }
    });
  }
}
