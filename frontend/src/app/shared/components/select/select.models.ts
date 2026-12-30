export interface SelectOption<T = string> {
  readonly value: T;
  readonly label: string;
  readonly description?: string;
  readonly disabled?: boolean;
}

export type SelectVariant = 'pill' | 'field';
export type SelectSize = 'sm' | 'md';
export type SelectAlign = 'start' | 'end';

export function toSelectOptions(
  values: readonly string[],
  emptyLabel?: string
): readonly SelectOption<string>[] {
  const mapped: SelectOption<string>[] = values.map((item) => ({
    value: item,
    label: item
  }));

  if (emptyLabel !== undefined) {
    return [{ value: '', label: emptyLabel }, ...mapped];
  }

  return mapped;
}
