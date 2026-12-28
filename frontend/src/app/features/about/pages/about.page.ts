import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import {
  IBSS_NAVBAR_BRAND,
  NavbarUserMenuItem,
  PUBLIC_USER_MENU_ITEMS,
  TopNavbarComponent,
  buildPublicNavbarActions,
  buildPublicNavbarItems,
  toNavbarUser
} from '../../../shared/components/top-navbar';
import { AboutBeliefsComponent } from '../components/about-beliefs.component';
import { AboutHeroComponent } from '../components/about-hero.component';
import { AboutHistoryComponent } from '../components/about-history.component';
import { AboutMinistriesComponent } from '../components/about-ministries.component';
import { AboutMissionVisionComponent } from '../components/about-mission-vision.component';
import { AboutPastorComponent } from '../components/about-pastor.component';
import { ABOUT_PAGE_CONTENT } from '../data/about.content';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [
    RouterLink,
    TopNavbarComponent,
    AboutHeroComponent,
    AboutMissionVisionComponent,
    AboutHistoryComponent,
    AboutPastorComponent,
    AboutBeliefsComponent,
    AboutMinistriesComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-top-navbar
      [brand]="navbarBrand"
      [items]="navItems"
      [actions]="navActions()"
      [user]="navbarUser()"
      [userMenuItems]="userMenuItems"
      behavior="smart-hide"
      variant="glass"
      alignment="grouped"
      [elevatedOnScroll]="true"
      maxWidth="var(--public-navbar-max)"
      [theme]="themeService.theme()"
      (themeToggle)="themeService.toggle()"
      (userMenuSelected)="onUserMenuSelected($event)">
    </app-top-navbar>

    <main class="about-main">
      <app-about-hero [hero]="content.hero" />

      <section id="mision-vision" class="about-section public-section-white" aria-labelledby="mv-heading">
        <div class="about-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">PROPÓSITO Y CONVICCIONES</span>
            <h2 id="mv-heading" class="public-heading">Misión, Visión y Valores</h2>
            <p class="public-subtitle">
              Todo lo que hacemos como iglesia local responde al llamado de amar a Dios, guardar Su Palabra
              y servir a nuestro prójimo.
            </p>
          </div>
          <app-about-mission-vision
            [missionVision]="content.missionVision"
            [values]="content.values" />
        </div>
      </section>

      <section id="historia" class="about-section public-section-tinted" aria-labelledby="history-heading">
        <div class="about-container">
          <app-about-history [history]="content.history" />
        </div>
      </section>

      <section id="pastor" class="about-section public-section-white" aria-labelledby="pastor-heading">
        <div class="about-container">
          <app-about-pastor [pastor]="content.pastor" />
        </div>
      </section>

      <section id="que-creemos" class="about-section public-section-tinted" aria-labelledby="beliefs-heading">
        <div class="about-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">DECLARACIÓN DE FE</span>
            <h2 id="beliefs-heading" class="public-heading">Qué creemos</h2>
            <p class="public-subtitle">
              Nuestras convicciones doctrinales fundamentales arraigadas en las Sagradas Escrituras y la fe bautista histórica.
            </p>
          </div>
          <app-about-beliefs [beliefs]="content.beliefs" />
        </div>
      </section>

      <section id="ministerios" class="about-section public-section-white" aria-labelledby="ministries-heading">
        <div class="about-container section-stack">
          <div class="public-section-header">
            <span class="public-eyebrow">VIDA EN COMUNIDAD</span>
            <h2 id="ministries-heading" class="public-heading">Ministerios y espacios semanales</h2>
            <p class="public-subtitle">
              Hay un lugar para cada etapa de la vida en {{ content.churchFullName }}.
            </p>
          </div>
          <app-about-ministries [ministries]="content.ministries" />
        </div>
      </section>
    </main>

    <footer class="about-footer">
      <div class="about-container footer-inner">
        <div class="footer-brand-copy">
          <span class="footer-brand">{{ content.churchFullName }} ({{ content.churchShortName }})</span>
          <span class="footer-location">{{ content.locationLabel }}</span>
        </div>
        <nav class="footer-links" aria-label="Navegación de pie de página">
          <a routerLink="/">Inicio</a>
          <a routerLink="/sermones">Sermones</a>
          <a routerLink="/visitanos">Visítanos</a>
          <a routerLink="/envivo">En vivo</a>
          <a routerLink="/donaciones">Donaciones</a>
        </nav>
      </div>
    </footer>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .about-main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .about-section {
      padding: clamp(3.75rem, 6.5vw, 5.5rem) var(--public-section-x);
      scroll-margin-top: 64px;
    }

    .about-container {
      width: 100%;
      max-width: 1180px;
      margin-inline: auto;
    }

    .section-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(2rem, 3.5vw, 2.85rem);
    }

    .about-footer {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      padding: var(--space-6) var(--public-section-x);
    }

    .footer-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .footer-brand-copy {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .footer-brand {
      font-size: 0.9rem;
      font-weight: 700;
    }

    .footer-location {
      font-size: 0.8rem;
      color: var(--text-muted-on-dark);
    }

    .footer-links {
      display: flex;
      gap: var(--space-4);
      flex-wrap: wrap;
      font-size: 0.85rem;
    }

    .footer-links a {
      color: var(--text-muted-on-dark);
      text-decoration: none;
    }

    .footer-links a:hover {
      color: var(--brand-sky);
    }
  `]
})
export class AboutPageComponent implements OnInit {
  private readonly titleService = inject(Title);
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);

  protected readonly content = ABOUT_PAGE_CONTENT;
  protected readonly navbarBrand = IBSS_NAVBAR_BRAND;
  protected readonly navItems = buildPublicNavbarItems();
  protected readonly userMenuItems = PUBLIC_USER_MENU_ITEMS;

  protected readonly navActions = computed(() =>
    buildPublicNavbarActions(this.authService.isAuthenticated())
  );

  protected readonly navbarUser = computed(() =>
    this.authService.isAuthenticated() ? toNavbarUser(this.authService.user()) : null
  );

  ngOnInit(): void {
    this.titleService.setTitle('Conócenos — Iglesia Bautista Soberano Señor');
  }

  protected onUserMenuSelected(item: NavbarUserMenuItem): void {
    if (item.id === 'logout') {
      this.authService.logout();
    }
  }
}
