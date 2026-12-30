import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  PLATFORM_ID,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectAlign, SelectOption, SelectSize, SelectVariant } from './select.models';

let nextSelectUid = 0;

function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

@Component({
  selector: 'app-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './select.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true
    }
  ],
  template: `
    <div
      class="select-root"
      [class.is-open]="isOpen()"
      [class.is-disabled]="isDisabled()"
      [class.variant-pill]="variant() === 'pill'"
      [class.variant-field]="variant() === 'field'"
      [class.size-sm]="size() === 'sm'"
      [class.size-md]="size() === 'md'">
      <button
        #triggerBtn
        type="button"
        role="combobox"
        class="select-trigger"
        [class.has-value]="hasNonEmptySelection()"
        [id]="resolvedId()"
        [disabled]="isDisabled()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy()"
        aria-haspopup="listbox"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-controls]="listboxId"
        [attr.aria-activedescendant]="activeOptionId()"
        (click)="toggle()"
        (keydown)="onTriggerKeydown($event)">
        <span class="select-trigger-label">{{ displayLabel() }}</span>
        <svg
          class="select-chevron"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true">
          <path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      @if (isOpen()) {
        <div
          class="select-panel"
          [class.is-upward]="openUpward()"
          [class.align-end]="align() === 'end'">
          @if (searchable()) {
            <div class="select-search-wrap">
              <svg
                class="select-search-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" stroke-linecap="round" />
              </svg>
              <input
                #searchInput
                type="text"
                class="select-search-input"
                autocomplete="off"
                [placeholder]="searchPlaceholder()"
                [value]="searchQuery()"
                [attr.aria-label]="searchPlaceholder()"
                (input)="onSearchInput($event)"
                (keydown)="onSearchKeydown($event)" />
            </div>
          }

          <div
            #listboxEl
            class="select-listbox"
            role="listbox"
            [id]="listboxId"
            [attr.aria-label]="ariaLabel()">
            @if (filteredOptions().length === 0) {
              <div class="select-empty" role="status">{{ emptyText() }}</div>
            } @else {
              @for (option of filteredOptions(); track option.value; let idx = $index) {
                <button
                  type="button"
                  role="option"
                  class="select-option"
                  [id]="optionDomId(idx)"
                  [class.is-selected]="isSelected(option)"
                  [class.is-active]="idx === activeIndex()"
                  [class.is-disabled]="option.disabled"
                  [disabled]="option.disabled"
                  [attr.aria-selected]="isSelected(option)"
                  [attr.aria-disabled]="option.disabled ? 'true' : null"
                  (mouseenter)="activeIndex.set(idx)"
                  (click)="selectOption(option)">
                  <span class="select-option-body">
                    <span class="select-option-label">{{ option.label }}</span>
                    @if (option.description) {
                      <span class="select-option-desc">{{ option.description }}</span>
                    }
                  </span>
                  @if (isSelected(option)) {
                    <svg
                      class="select-check"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      aria-hidden="true">
                      <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  }
                </button>
              }
            }
          </div>
        </div>
      }
    </div>
  `
})
export class SelectComponent<T = string> implements ControlValueAccessor {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly triggerBtn = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly listboxEl = viewChild<ElementRef<HTMLDivElement>>('listboxEl');

  private readonly uid = `app-select-${++nextSelectUid}`;
  protected readonly listboxId = `${this.uid}-listbox`;

  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly value = input<T | null | undefined>(undefined);
  readonly placeholder = input('Seleccionar...');
  readonly ariaLabel = input<string | null>(null);
  readonly ariaLabelledBy = input<string | null>(null);
  readonly inputId = input<string | null>(null);
  readonly variant = input<SelectVariant>('pill');
  readonly size = input<SelectSize>('md');
  readonly align = input<SelectAlign>('start');
  readonly searchable = input(false);
  readonly searchPlaceholder = input('Buscar...');
  readonly emptyText = input('Sin resultados');
  readonly disabled = input(false);

  readonly valueChange = output<T>();

  protected readonly internalValue = signal<T | null>(null);
  protected readonly cvaDisabled = signal(false);
  protected readonly isOpen = signal(false);
  protected readonly openUpward = signal(false);
  protected readonly activeIndex = signal(-1);
  protected readonly searchQuery = signal('');

  private typeaheadBuffer = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  private onChange: (value: T | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly resolvedId = computed(() => this.inputId() ?? `${this.uid}-trigger`);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  protected readonly selectedOption = computed(() => {
    const current = this.internalValue();
    return this.options().find((opt) => Object.is(opt.value, current)) ?? null;
  });

  protected readonly displayLabel = computed(() => {
    const selected = this.selectedOption();
    return selected ? selected.label : this.placeholder();
  });

  protected readonly hasNonEmptySelection = computed(() => {
    const val = this.internalValue();
    return val !== null && val !== undefined && val !== '';
  });

  protected readonly filteredOptions = computed(() => {
    const list = this.options();
    if (!this.searchable()) {
      return list;
    }
    const query = normalizeForSearch(this.searchQuery());
    if (!query) {
      return list;
    }
    return list.filter((opt) => {
      const labelMatch = normalizeForSearch(opt.label).includes(query);
      const descMatch = opt.description ? normalizeForSearch(opt.description).includes(query) : false;
      return labelMatch || descMatch;
    });
  });

  protected readonly activeOptionId = computed(() => {
    if (!this.isOpen() || this.activeIndex() < 0) {
      return null;
    }
    return this.optionDomId(this.activeIndex());
  });

  constructor() {
    effect(() => {
      const boundValue = this.value();
      if (boundValue !== undefined) {
        this.internalValue.set(boundValue);
      }
    });
  }

  writeValue(value: T | null): void {
    this.internalValue.set(value ?? null);
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: PointerEvent): void {
    if (!this.isOpen()) {
      return;
    }
    const target = event.target;
    if (target instanceof Node && !this.hostRef.nativeElement.contains(target)) {
      this.close(false);
    }
  }

  protected optionDomId(index: number): string {
    return `${this.uid}-opt-${index}`;
  }

  protected isSelected(option: SelectOption<T>): boolean {
    return Object.is(option.value, this.internalValue());
  }

  protected toggle(): void {
    if (this.isDisabled()) {
      return;
    }
    if (this.isOpen()) {
      this.close(false);
    } else {
      this.open();
    }
  }

  protected open(): void {
    if (this.isDisabled() || this.isOpen()) {
      return;
    }
    this.searchQuery.set('');
    this.computePlacement();
    this.isOpen.set(true);

    const list = this.filteredOptions();
    const selectedIdx = list.findIndex((opt) => this.isSelected(opt) && !opt.disabled);
    const initialIdx = selectedIdx >= 0 ? selectedIdx : this.findFirstEnabledIndex(list);
    this.activeIndex.set(initialIdx);

    if (isPlatformBrowser(this.platformId)) {
      queueMicrotask(() => {
        if (this.searchable()) {
          this.searchInput()?.nativeElement.focus();
        }
        this.scrollActiveOptionIntoView();
      });
    }
  }

  protected close(restoreFocus: boolean): void {
    if (!this.isOpen()) {
      return;
    }
    this.isOpen.set(false);
    this.searchQuery.set('');
    this.activeIndex.set(-1);
    this.onTouched();

    if (restoreFocus) {
      this.triggerBtn()?.nativeElement.focus();
    }
  }

  protected selectOption(option: SelectOption<T>): void {
    if (option.disabled) {
      return;
    }
    const changed = !Object.is(option.value, this.internalValue());
    this.internalValue.set(option.value);
    if (changed) {
      this.onChange(option.value);
      this.valueChange.emit(option.value);
    }
    this.close(true);
  }

  protected onSearchInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.searchQuery.set(inputEl.value);
    const list = this.filteredOptions();
    this.activeIndex.set(this.findFirstEnabledIndex(list));
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.isOpen()) {
          this.open();
        } else {
          this.moveActive(1);
        }
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.isOpen()) {
          this.open();
        } else {
          this.moveActive(-1);
        }
        return;
      case 'Home':
        if (this.isOpen()) {
          event.preventDefault();
          this.activeIndex.set(this.findFirstEnabledIndex(this.filteredOptions()));
          this.scrollActiveOptionIntoView();
        }
        return;
      case 'End':
        if (this.isOpen()) {
          event.preventDefault();
          this.activeIndex.set(this.findLastEnabledIndex(this.filteredOptions()));
          this.scrollActiveOptionIntoView();
        }
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!this.isOpen()) {
          this.open();
        } else {
          this.selectActiveOption();
        }
        return;
      case 'Escape':
        if (this.isOpen()) {
          event.preventDefault();
          this.close(true);
        }
        return;
      case 'Tab':
        if (this.isOpen()) {
          this.close(false);
        }
        return;
      default:
        if (!this.searchable() && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          this.handleTypeahead(event.key);
        }
    }
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveActive(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        this.moveActive(-1);
        return;
      case 'Enter':
        event.preventDefault();
        this.selectActiveOption();
        return;
      case 'Escape':
        event.preventDefault();
        this.close(true);
        return;
      case 'Tab':
        this.close(false);
        return;
    }
  }

  private selectActiveOption(): void {
    const idx = this.activeIndex();
    const option = this.filteredOptions()[idx];
    if (option && !option.disabled) {
      this.selectOption(option);
    }
  }

  private moveActive(delta: number): void {
    const list = this.filteredOptions();
    const total = list.length;
    if (total === 0) {
      this.activeIndex.set(-1);
      return;
    }

    let next = this.activeIndex();
    for (let step = 0; step < total; step++) {
      next = (next + delta + total) % total;
      if (!list[next].disabled) {
        this.activeIndex.set(next);
        this.scrollActiveOptionIntoView();
        return;
      }
    }
  }

  private findFirstEnabledIndex(list: readonly SelectOption<T>[]): number {
    return list.findIndex((opt) => !opt.disabled);
  }

  private findLastEnabledIndex(list: readonly SelectOption<T>[]): number {
    for (let i = list.length - 1; i >= 0; i--) {
      if (!list[i].disabled) {
        return i;
      }
    }
    return -1;
  }

  private handleTypeahead(char: string): void {
    if (this.typeaheadTimer) {
      clearTimeout(this.typeaheadTimer);
    }
    this.typeaheadBuffer += normalizeForSearch(char);
    this.typeaheadTimer = setTimeout(() => {
      this.typeaheadBuffer = '';
    }, 500);

    const list = this.filteredOptions();
    const matchIdx = list.findIndex(
      (opt) => !opt.disabled && normalizeForSearch(opt.label).startsWith(this.typeaheadBuffer)
    );
    if (matchIdx >= 0) {
      if (this.isOpen()) {
        this.activeIndex.set(matchIdx);
        this.scrollActiveOptionIntoView();
      } else {
        const option = list[matchIdx];
        this.internalValue.set(option.value);
        this.onChange(option.value);
        this.valueChange.emit(option.value);
      }
    }
  }

  private computePlacement(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.openUpward.set(false);
      return;
    }
    const rect = this.triggerBtn()?.nativeElement.getBoundingClientRect();
    if (!rect) {
      this.openUpward.set(false);
      return;
    }
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    this.openUpward.set(spaceBelow < 240 && spaceAbove > spaceBelow);
  }

  private scrollActiveOptionIntoView(): void {
    const idx = this.activeIndex();
    const container = this.listboxEl()?.nativeElement;
    if (idx < 0 || !container) {
      return;
    }
    const activeEl = container.querySelector<HTMLElement>(`#${this.optionDomId(idx)}`);
    activeEl?.scrollIntoView?.({ block: 'nearest' });
  }
}
