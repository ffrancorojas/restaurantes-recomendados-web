import { SelectField } from '@components/ui/controls/standalone/select-field';
import type { FiltersValueChangeParams } from '../../filters.types';

type LocalityFilterProps = {
  value: string;
  options: readonly string[];
  onChange: (params: FiltersValueChangeParams) => void;
};

export function LocalityFilter({ value, options, onChange }: LocalityFilterProps) {
  return (
    <SelectField
      label="Localidad"
      className="min-width-zero"
      value={value}
      options={[
        { value: '', label: 'Todas las localidades' },
        ...options.map((locality) => ({ value: locality, label: locality })),
      ]}
      emptyValueLabel="Todas las localidades"
      onChange={onChange}
    />
  );
}
