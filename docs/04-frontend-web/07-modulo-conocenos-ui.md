# Módulo Conócenos (Identidad Institucional Pública)

## 1. Propósito y Ruta (`/conocenos`)

Implementado de forma aislada en `frontend/src/app/features/about/` con lazy loading desde [app.routes.ts](../../frontend/src/app/app.routes.ts) y enlazado en la barra de navegación pública mediante [top-navbar.presets.ts](../../frontend/src/app/shared/components/top-navbar/top-navbar.presets.ts).

## 2. Arquitectura de Componentes

| Componente | Responsabilidad |
| :--- | :--- |
| [about.page.ts](../../frontend/src/app/features/about/pages/about.page.ts) | Contenedor principal con `<app-top-navbar>`, alternancia de bandas `.public-section-white` / `.public-section-tinted`, título de documento y pie de página institucional. |
| [about-hero.component.ts](../../frontend/src/app/features/about/components/about-hero.component.ts) | Portada editorial fotográfica con scrim oscuro, versículo lema (`Romanos 11:36`) y anclas directas a cada bloque de la página. |
| [about-mission-vision.component.ts](../../frontend/src/app/features/about/components/about-mission-vision.component.ts) | Tarjetas destacadas de **Misión** y **Visión** junto a la grilla de **Valores Fundamentales** con citas bíblicas. |
| [about-history.component.ts](../../frontend/src/app/features/about/components/about-history.component.ts) | Relato histórico de IBSS en Guamaní - Cornejo (Quito), fotografías institucionales y línea de hitos cronológicos. |
| [about-pastor.component.ts](../../frontend/src/app/features/about/components/about-pastor.component.ts) | Perfil del **Pastor Adrián Muñoz**, enfoque de predicación expositiva, enlaces directos a `/sermones` y `/visitanos`, y nota sobre liderazgo compartido. |
| [about-beliefs.component.ts](../../frontend/src/app/features/about/components/about-beliefs.component.ts) | **Declaración de Fe** interactiva en acordeón accesible (`aria-expanded`) con control de expandir/contraer todo y referencias bíblicas. |
| [about-ministries.component.ts](../../frontend/src/app/features/about/components/about-ministries.component.ts) | Resumen de ministerios y reuniones semanales más bloque de cierre con llamados a la acción hacia `/visitanos`, `/sermones` y `/donaciones`. |

## 3. Modelo y Contenido Centralizado

- Contratos tipados: [about.models.ts](../../frontend/src/app/features/about/models/about.models.ts).
- Fuente única de contenido institucional: [about.content.ts](../../frontend/src/app/features/about/data/about.content.ts).
- Pruebas unitarias (Vitest): [about-beliefs.component.spec.ts](../../frontend/src/app/features/about/components/about-beliefs.component.spec.ts).
