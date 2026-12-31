import { Params } from '@angular/router';

export interface BreadcrumbItem {
  readonly label: string;
  readonly route?: string | readonly string[];
  readonly queryParams?: Params | null;
  readonly fragment?: string;
  readonly showBackIcon?: boolean;
}
