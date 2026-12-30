import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SelectComponent, SelectOption } from '../../../shared/components/select';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  TaskPriority
} from '../models/communications.models';

const COLUMNS: readonly { status: CoordinationTaskStatus; label: string }[] = [
  { status: 'Backlog', label: 'Pendientes' },
  { status: 'InProgress', label: 'En progreso' },
  { status: 'InReview', label: 'En revisión' },
  { status: 'Done', label: 'Completadas' }
];

const PRIORITY_OPTIONS: readonly SelectOption<TaskPriority>[] = [
  { value: 'Low', label: 'Prioridad baja' },
  { value: 'Medium', label: 'Prioridad media' },
  { value: 'High', label: 'Prioridad alta' },
  { value: 'Urgent', label: 'Urgente' }
];

const STATUS_OPTIONS: readonly SelectOption<CoordinationTaskStatus>[] = COLUMNS.map((col) => ({
  value: col.status,
  label: col.label
}));

@Component({
  selector: 'app-coordination-board',
  standalone: true,
  imports: [ReactiveFormsModule, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="board-stack" aria-labelledby="board-heading">
      <div class="card create-panel">
        <div class="create-head">
          <h2 id="board-heading" class="panel-title">Nueva tarea de coordinación</h2>
          <p class="panel-description">Asigna rápidamente pendientes para el equipo de comunicaciones.</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submitTask()" class="board-create-form">
          <input
            class="input"
            type="text"
            formControlName="title"
            placeholder="Ej. Recortar resumen del domingo y subir portada"
            aria-label="Título de la tarea" />
          <app-select
            formControlName="priority"
            [options]="priorityOptions"
            variant="pill"
            size="md"
            ariaLabel="Prioridad de la tarea" />
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid">Agregar tarea</button>
        </form>
      </div>

      <div class="grid-4">
        @for (col of columns; track col.status) {
          <div class="board-column">
            <div class="column-header">
              <h3 class="column-title font-heading">{{ col.label }}</h3>
              <span class="column-count mono">{{ groupedTasks()[col.status].length }}</span>
            </div>

            <div class="column-body">
              @if (groupedTasks()[col.status].length === 0) {
                <p class="column-empty">Sin tareas</p>
              } @else {
                @for (task of groupedTasks()[col.status]; track task.id) {
                  <article class="task-card">
                    <div class="task-top">
                      <span class="task-priority font-heading" [attr.data-priority]="task.priority">
                        {{ priorityLabel(task.priority) }}
                      </span>
                    </div>
                    <h4 class="task-title">{{ task.title }}</h4>
                    @if (task.description) {
                      <p class="task-desc">{{ task.description }}</p>
                    }
                    <app-select
                      class="task-select"
                      [options]="statusOptions"
                      [value]="task.status"
                      variant="field"
                      size="sm"
                      ariaLabel="Cambiar estado de la tarea"
                      (valueChange)="onStatusChange(task.id, $event)" />
                  </article>
                }
              }
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .board-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .create-panel {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .create-head .panel-description {
      margin-bottom: 0;
    }

    .board-create-form {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 186px auto;
      gap: var(--space-3);
      align-items: center;
    }

    .board-create-form .input {
      border-radius: var(--radius-pill);
      padding-inline: 1.05rem;
    }

    .board-column {
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      min-height: 220px;
    }

    .column-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--border-subtle);
    }

    .column-title {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-heading);
    }

    .column-count {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--accent-gold-text);
    }

    .column-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      flex: 1;
    }

    .column-empty {
      margin: auto 0;
      text-align: center;
      font-size: 0.82rem;
      color: var(--text-secondary);
      opacity: 0.75;
      padding: var(--space-5) 0;
    }

    .task-card {
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .task-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .task-priority {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .task-priority[data-priority='Urgent'] {
      color: var(--status-danger-text);
    }

    .task-priority[data-priority='High'] {
      color: var(--status-warning-text);
    }

    .task-priority[data-priority='Medium'] {
      color: var(--status-info-text);
    }

    .task-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 0.9rem;
      font-weight: 600;
      line-height: 1.35;
      color: var(--text-heading);
    }

    .task-desc {
      margin: 0;
      font-size: 0.82rem;
      line-height: 1.5;
      color: var(--text-secondary);
    }

    .task-select {
      margin-top: var(--space-1);
      display: block;
    }

    @media (max-width: 720px) {
      .board-create-form {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CoordinationBoardComponent {
  private readonly fb = inject(FormBuilder);

  readonly tasks = input.required<CoordinationTask[]>();
  readonly projectId = input<string | null>(null);
  readonly createTask = output<CreateCoordinationTaskRequest>();
  readonly moveTask = output<{ taskId: string; status: CoordinationTaskStatus }>();

  protected readonly columns = COLUMNS;
  protected readonly priorityOptions = PRIORITY_OPTIONS;
  protected readonly statusOptions = STATUS_OPTIONS;

  protected readonly groupedTasks = computed<Record<CoordinationTaskStatus, CoordinationTask[]>>(() => {
    const groups: Record<CoordinationTaskStatus, CoordinationTask[]> = {
      Backlog: [],
      InProgress: [],
      InReview: [],
      Done: []
    };

    for (const task of this.tasks()) {
      groups[task.status].push(task);
    }

    return groups;
  });

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    priority: ['Medium' as TaskPriority]
  });

  protected submitTask(): void {
    if (this.form.invalid) return;

    const { title, priority } = this.form.getRawValue();
    this.createTask.emit({
      mediaProjectId: this.projectId(),
      title,
      description: '',
      priority,
      assignedUserId: null,
      dueDateUtc: null
    });

    this.form.reset({ title: '', priority: 'Medium' });
  }

  protected onStatusChange(taskId: string, status: CoordinationTaskStatus): void {
    this.moveTask.emit({ taskId, status });
  }

  protected priorityLabel(priority: TaskPriority): string {
    switch (priority) {
      case 'Urgent': return 'Urgente';
      case 'High': return 'Alta';
      case 'Medium': return 'Media';
      default: return 'Baja';
    }
  }
}
