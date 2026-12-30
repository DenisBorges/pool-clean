import { TextField } from '../../shared/ui/TextField';

export function SearchField(props: { value: string; onChange: (value: string) => void }) {
  return (
    <TextField
      id="search"
      type="search"
      label="Buscar por nome ou data"
      hideLabel
      placeholder="Buscar por nome ou data"
      {...props}
    />
  );
}
