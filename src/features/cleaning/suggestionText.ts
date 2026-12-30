import { displayName } from '../../domain/products';
import type { NoSuggestionReason, Source } from '../../domain/suggestions';

export const NO_SUGGESTION: Record<NoSuggestionReason, string> = {
  'never-used': 'Sem uso anterior para sugerir',
  'no-previous': 'A sugestão aparece no próximo ciclo',
};

export const sourceLabel =
  (cleaningNames: ReadonlyMap<string, string>) =>
  ({ cycle, sameCleaning }: Source): string => {
    const name = displayName(cycle.name);
    if (sameCleaning) return name;
    return `${cleaningNames.get(cycle.cleaningId) ?? 'Sem nome'}, ${name}`;
  };
