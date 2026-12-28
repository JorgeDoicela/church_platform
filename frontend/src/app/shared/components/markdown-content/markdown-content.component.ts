import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseMarkdown } from './markdown-parser.util';

@Component({
  selector: 'app-markdown-content',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './markdown-content.component.scss',
  template: `
    <div class="md-root" [class.md-compact]="variant() === 'compact'">
      @for (block of blocks(); track $index) {
        @switch (block.type) {
          @case ('heading') {
            @if (block.level === 1) {
              <h3 class="md-h1">
                @for (tok of block.inlines; track $index) {
                  @switch (tok.type) {
                    @case ('strong') { <strong>{{ tok.text }}</strong> }
                    @case ('em') { <em>{{ tok.text }}</em> }
                    @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                    @case ('link') {
                      @if (tok.isInternal) {
                        <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                      } @else {
                        <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                      }
                    }
                    @default { {{ tok.text }} }
                  }
                }
              </h3>
            } @else if (block.level === 2) {
              <h4 class="md-h2">
                @for (tok of block.inlines; track $index) {
                  @switch (tok.type) {
                    @case ('strong') { <strong>{{ tok.text }}</strong> }
                    @case ('em') { <em>{{ tok.text }}</em> }
                    @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                    @case ('link') {
                      @if (tok.isInternal) {
                        <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                      } @else {
                        <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                      }
                    }
                    @default { {{ tok.text }} }
                  }
                }
              </h4>
            } @else {
              <h5 class="md-h3">
                @for (tok of block.inlines; track $index) {
                  @switch (tok.type) {
                    @case ('strong') { <strong>{{ tok.text }}</strong> }
                    @case ('em') { <em>{{ tok.text }}</em> }
                    @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                    @case ('link') {
                      @if (tok.isInternal) {
                        <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                      } @else {
                        <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                      }
                    }
                    @default { {{ tok.text }} }
                  }
                }
              </h5>
            }
          }
          @case ('paragraph') {
            <p class="md-p">
              @for (tok of block.inlines; track $index) {
                @switch (tok.type) {
                  @case ('strong') { <strong>{{ tok.text }}</strong> }
                  @case ('em') { <em>{{ tok.text }}</em> }
                  @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                  @case ('link') {
                    @if (tok.isInternal) {
                      <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                    } @else {
                      <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                    }
                  }
                  @default { {{ tok.text }} }
                }
              }
            </p>
          }
          @case ('ul') {
            <ul class="md-list">
              @for (item of block.items; track $index) {
                <li>
                  @for (tok of item; track $index) {
                    @switch (tok.type) {
                      @case ('strong') { <strong>{{ tok.text }}</strong> }
                      @case ('em') { <em>{{ tok.text }}</em> }
                      @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                      @case ('link') {
                        @if (tok.isInternal) {
                          <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                        } @else {
                          <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                        }
                      }
                      @default { {{ tok.text }} }
                    }
                  }
                </li>
              }
            </ul>
          }
          @case ('ol') {
            <ol class="md-list md-ol">
              @for (item of block.items; track $index) {
                <li>
                  @for (tok of item; track $index) {
                    @switch (tok.type) {
                      @case ('strong') { <strong>{{ tok.text }}</strong> }
                      @case ('em') { <em>{{ tok.text }}</em> }
                      @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                      @case ('link') {
                        @if (tok.isInternal) {
                          <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                        } @else {
                          <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                        }
                      }
                      @default { {{ tok.text }} }
                    }
                  }
                </li>
              }
            </ol>
          }
          @case ('blockquote') {
            <blockquote class="md-quote">
              @for (tok of block.inlines; track $index) {
                @switch (tok.type) {
                  @case ('strong') { <strong>{{ tok.text }}</strong> }
                  @case ('em') { <em>{{ tok.text }}</em> }
                  @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                  @case ('link') {
                    @if (tok.isInternal) {
                      <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                    } @else {
                      <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                    }
                  }
                  @default { {{ tok.text }} }
                }
              }
            </blockquote>
          }
          @case ('table') {
            <div class="md-table-wrap">
              <table class="md-table">
                <thead>
                  <tr>
                    @for (cell of block.headers; track $index) {
                      <th>
                        @for (tok of cell; track $index) {
                          @switch (tok.type) {
                            @case ('strong') { <strong>{{ tok.text }}</strong> }
                            @default { {{ tok.text }} }
                          }
                        }
                      </th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of block.rows; track $index) {
                    <tr>
                      @for (cell of row; track $index) {
                        <td>
                          @for (tok of cell; track $index) {
                            @switch (tok.type) {
                              @case ('strong') { <strong>{{ tok.text }}</strong> }
                              @case ('em') { <em>{{ tok.text }}</em> }
                              @case ('code') { <code class="md-code">{{ tok.text }}</code> }
                              @case ('link') {
                                @if (tok.isInternal) {
                                  <a class="md-link" [routerLink]="tok.href">{{ tok.text }}</a>
                                } @else {
                                  <a class="md-link" [href]="tok.href" target="_blank" rel="noopener noreferrer">{{ tok.text }}</a>
                                }
                              }
                              @default { {{ tok.text }} }
                            }
                          }
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      }
    </div>
  `
})
export class MarkdownContentComponent {
  readonly content = input.required<string>();
  readonly variant = input<'default' | 'compact'>('default');

  protected readonly blocks = computed(() => parseMarkdown(this.content()));
}
