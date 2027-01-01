# Frontend Web: Módulo Communications (Angular 21)

## 1. Enrutamiento y Protección RBAC

Definido en [app.routes.ts](../../frontend/src/app/app.routes.ts) y [communications.routes.ts](../../frontend/src/app/features/communications/communications.routes.ts) (ver el mapa completo de rutas en [Arquitectura Frontend](../01-arquitectura/03-frontend-feature-based.md)):

| Ruta | Shell | Guards | Permisos requeridos |
| :--- | :--- | :--- | :--- |
| `/communications` | `MainShellComponent` (lazy) | `authGuard` + `permissionGuard` | Cualquiera de `communications:projects:read`, `communications:tasks:read` |

La directiva estructural `*appHasPermission` ([has-permission.directive.ts](../../frontend/src/app/core/rbac/has-permission.directive.ts)) oculta controles individuales (como el alta o cambio de estado de tareas) cuando el usuario carece del permiso específico.

## 2. Gestión de Estado

- **`CommunicationsApiService`:** Capa HTTP estrictamente tipada ([communications-api.service.ts](../../frontend/src/app/features/communications/services/communications-api.service.ts)) para proyectos (`GET/POST .../projects`, `POST .../archive`), tareas de coordinación (`GET/POST .../tasks`, `PATCH .../tasks/{taskId}/status`) y frases bíblicas destacadas (`GET/POST/PUT/DELETE .../featured-quotes`, `POST .../activate`).
- **`CommunicationsStateService`:** Provisto a nivel de página (`CommunicationsWorkspacePageComponent`, no en `root`), mantiene el estado de `projects`, `tasks`, `featuredQuotes`, `loading` y `error` en Signals ([communications-state.service.ts](../../frontend/src/app/features/communications/services/communications-state.service.ts)).

## 3. Catálogo de Componentes de la Feature

| Componente | Tipo | Archivo | Responsabilidad |
| :--- | :--- | :--- | :--- |
| `CommunicationsWorkspacePageComponent` | Smart (Page) | [communications-workspace.page.ts](../../frontend/src/app/features/communications/pages/communications-workspace.page.ts) | Carga proyectos y tareas del ministerio, provee `CommunicationsStateService` y coordina el tablero. |
| `CoordinationBoardComponent` | Dumb (UI) | [coordination-board.component.ts](../../frontend/src/app/features/communications/components/coordination-board.component.ts) | Renderiza las 4 columnas de estado (`Backlog`, `InProgress`, `InReview`, `Done`), formulario de alta y cambio de columna. |
| `FeaturedQuotesPanelComponent` | Dumb (UI) | [featured-quotes-panel.component.ts](../../frontend/src/app/features/communications/components/featured-quotes-panel.component.ts) | Permite crear, editar, activar y eliminar frases bíblicas destacadas mostradas en la sección animada de la portada pública (`/`). |
