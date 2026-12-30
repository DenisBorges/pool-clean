import { createStore, type StoreApi } from 'zustand/vanilla';
import {
  createCleaning,
  createCycle,
  cyclesOf,
  defaultCleaningName,
  hasAnyInput,
  nextCleaningNumber,
  nextCycleNumber,
} from '../domain/factories';
import { freezeCycles, lockExtras } from '../domain/priceSnapshot';
import { displayName, emptyCatalog, emptyPackage, getEntry, withEntry } from '../domain/products';
import type { AppData, Cleaning, Cycle, Entry, PhProductId, ProductPackage } from '../domain/types';
import { createAutosave } from './autosave';
import type {
  AppDataRepository,
  BackupCodec,
  ClipboardWriter,
  Clock,
  FileSaver,
  IdGenerator,
} from './ports';
import { restore, type Memento, type UndoTarget } from './undo';

export interface Draft {
  cleaning: Cleaning;
  cycle: Cycle;
}
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';
export type LoadIssue =
  { type: 'corrupted'; raw: string } | { type: 'newer-version' } | { type: 'unavailable' } | null;
export interface Toast {
  key: number;
  message: string;
  undo: Memento | null;
}

export interface AppState {
  data: AppData;
  /** Limpeza nova ainda não editada: não é gravada nem aparece no histórico. */
  draft: Draft | null;
  saveStatus: SaveStatus;
  loadIssue: LoadIssue;
  toast: Toast | null;

  startCleaning(): string;
  renameCleaning(cleaningId: string, name: string): void;
  renameCycle(cycleId: string, name: string): void;
  setEntry(cycleId: string, entryId: string, patch: Partial<Entry>): void;
  setPhProduct(cycleId: string, phProduct: PhProductId | null): void;
  applyEntry(cycleId: string, entryId: string, entry: Entry, phProduct?: PhProductId): void;
  setLabor(cycleId: string, labor: string): void;
  useCurrentPrices(cycleId: string): void;
  addCycle(cleaningId: string): string | null;
  closeCleaning(cleaningId: string): boolean;
  reopenCleaning(cleaningId: string): void;
  /** Devolve o ciclo que deve ficar aberto. */
  deleteCycle(cycleId: string): string | null;
  deleteCleaning(cleaningId: string): void;
  leaveCleaning(cleaningId: string): void;
  setProduct(productId: string, patch: Partial<ProductPackage>): void;
  addProduct(): string;
  renameProduct(productId: string, name: string): void;
  removeProduct(productId: string): void;

  showMessage(message: string): void;
  dismissToast(): void;
  undo(): UndoTarget | null;

  readBackup(text: string): AppData | null;
  importData(data: AppData): void;
  downloadBackup(): void;
  downloadCorrupted(): void;
  copyText(text: string): Promise<void>;

  flush(): void;
  reload(): void;
}

export type AppStore = StoreApi<AppState>;

export interface AppStoreDeps {
  repository: AppDataRepository;
  clock: Clock;
  createId: IdGenerator;
  backup: BackupCodec;
  writeClipboard: ClipboardWriter;
  saveFile: FileSaver;
}

const emptyData = (): AppData => ({
  products: emptyCatalog(),
  customProducts: [],
  cleanings: [],
  cycles: [],
});

const pad = (value: number) => String(value).padStart(2, '0');
function localDateStamp(epoch: number): string {
  const date = new Date(epoch);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function createAppStore(deps: AppStoreDeps): AppStore {
  const { repository, clock, createId } = deps;
  let toastKey = 0;

  return createStore<AppState>()((set, get) => {
    const autosave = createAutosave(() => {
      const result = repository.save(get().data);
      set({ saveStatus: result.ok ? 'saved' : 'error' });
    });

    const commit = (data: AppData, extra: Partial<AppState> = {}) => {
      set({ ...extra, data, saveStatus: 'saving' });
      autosave.schedule();
    };

    const notify = (message: string, undo: Memento | null = null): Toast => ({
      key: (toastKey += 1),
      message,
      undo,
    });

    const load = (): Partial<AppState> => {
      const result = repository.load();
      switch (result.status) {
        case 'ok':
          return { data: result.data, loadIssue: null };
        case 'empty':
          return { data: emptyData(), loadIssue: null };
        case 'corrupted':
          return { data: emptyData(), loadIssue: { type: 'corrupted', raw: result.raw } };
        case 'newer-version':
          return { loadIssue: { type: 'newer-version' } };
        case 'unavailable':
          return { loadIssue: { type: 'unavailable' }, saveStatus: 'error' };
      }
    };

    /** Dados com a limpeza pedida já salva, caso ela ainda seja rascunho. */
    const materialize = (cleaningId: string): { data: AppData; draft: Draft | null } => {
      const { data, draft } = get();
      if (draft?.cleaning.id !== cleaningId) return { data, draft };
      const number = nextCleaningNumber(data.cleanings);
      const { cleaning, cycle } = draft;
      const name =
        cleaning.name === defaultCleaningName(cleaning.number)
          ? defaultCleaningName(number)
          : cleaning.name;
      return {
        data: {
          ...data,
          cleanings: [...data.cleanings, { ...cleaning, number, name }],
          cycles: [...data.cycles, cycle],
        },
        draft: null,
      };
    };

    const findCycle = (cycleId: string): Cycle | undefined => {
      const { data, draft } = get();
      if (draft?.cycle.id === cycleId) return draft.cycle;
      return data.cycles.find((cycle) => cycle.id === cycleId);
    };

    const editCycle = (cycleId: string, change: (cycle: Cycle) => Cycle) => {
      const target = findCycle(cycleId);
      if (!target) return;
      const { data, draft } = materialize(target.cleaningId);
      const cycles = data.cycles.map((cycle) =>
        cycle.id === cycleId ? lockExtras(change(cycle), data.products) : cycle,
      );
      commit({ ...data, cycles }, { draft });
    };

    const editCleaning = (cleaningId: string, change: (cleaning: Cleaning) => Cleaning) => {
      const { data, draft } = materialize(cleaningId);
      const cleanings = data.cleanings.map((cleaning) =>
        cleaning.id === cleaningId ? change(cleaning) : cleaning,
      );
      commit({ ...data, cleanings }, { draft });
    };

    const newDraft = (): Draft => {
      const now = clock();
      const number = nextCleaningNumber(get().data.cleanings);
      const cleaning = createCleaning({ id: createId(), number, now });
      const cycle = createCycle({ id: createId(), cleaningId: cleaning.id, number: 1, now });
      return { cleaning, cycle };
    };

    const initial = {
      data: emptyData(),
      draft: null,
      saveStatus: 'idle' as SaveStatus,
      loadIssue: null as LoadIssue,
      toast: null,
    };

    return {
      ...initial,
      ...load(),

      startCleaning() {
        const { draft } = get();
        const fresh = newDraft();
        // Rascunho intocado é reaproveitado, com número e data atualizados.
        const next = draft
          ? {
              cleaning: { ...fresh.cleaning, id: draft.cleaning.id },
              cycle: { ...fresh.cycle, id: draft.cycle.id, cleaningId: draft.cleaning.id },
            }
          : fresh;
        set({ draft: next });
        return next.cleaning.id;
      },

      renameCleaning(cleaningId, name) {
        editCleaning(cleaningId, (cleaning) => ({ ...cleaning, name }));
      },
      renameCycle(cycleId, name) {
        editCycle(cycleId, (cycle) => ({ ...cycle, name }));
      },
      setEntry(cycleId, entryId, patch) {
        editCycle(cycleId, (cycle) =>
          withEntry(cycle, entryId, { ...getEntry(cycle, entryId), ...patch }),
        );
      },
      setPhProduct(cycleId, phProduct) {
        editCycle(cycleId, (cycle) => ({
          ...cycle,
          phProduct,
          entries: { ...cycle.entries, ph: { quantity: '', unit: null } },
        }));
      },
      applyEntry(cycleId, entryId, entry, phProduct) {
        editCycle(cycleId, (cycle) =>
          withEntry({ ...cycle, phProduct: phProduct ?? cycle.phProduct }, entryId, entry),
        );
      },
      setLabor(cycleId, labor) {
        editCycle(cycleId, (cycle) => ({ ...cycle, labor }));
      },
      useCurrentPrices(cycleId) {
        editCycle(cycleId, (cycle) => ({ ...cycle, priceSnapshot: null }));
      },

      addCycle(cleaningId) {
        const { data, draft } = materialize(cleaningId);
        if (!data.cleanings.some((cleaning) => cleaning.id === cleaningId)) return null;
        const cycle = createCycle({
          id: createId(),
          cleaningId,
          number: nextCycleNumber(data.cycles, cleaningId),
          now: clock(),
        });
        const frozen = freezeCycles(data.cycles, new Set([cleaningId]), data.products);
        commit({ ...data, cycles: [...frozen, cycle] }, { draft });
        return cycle.id;
      },

      closeCleaning(cleaningId) {
        const { data, draft } = get();
        const own = cyclesOf(data.cycles, cleaningId);
        if (draft?.cleaning.id === cleaningId || !hasAnyInput(own)) {
          set({ toast: notify('Preencha algum campo antes de encerrar.') });
          return false;
        }
        const cleaning = data.cleanings.find((item) => item.id === cleaningId);
        if (!cleaning) return false;
        const frozenIds = own.filter((cycle) => !cycle.priceSnapshot).map((cycle) => cycle.id);
        const closedAt = clock();
        commit(
          {
            ...data,
            cleanings: data.cleanings.map((item) =>
              item.id === cleaningId ? { ...item, closedAt } : item,
            ),
            cycles: freezeCycles(data.cycles, new Set([cleaningId]), data.products),
          },
          {
            toast: notify(`${displayName(cleaning.name)} encerrada.`, {
              type: 'close',
              cleaningId,
              frozenIds,
            }),
          },
        );
        return true;
      },

      reopenCleaning(cleaningId) {
        editCleaning(cleaningId, (cleaning) => ({ ...cleaning, closedAt: null }));
      },

      deleteCycle(cycleId) {
        const target = findCycle(cycleId);
        if (!target) return null;
        const { data, draft } = get();
        const { cleaningId } = target;
        const message = `${displayName(target.name)} excluído.`;
        const blank = (number: number) =>
          createCycle({ id: createId(), cleaningId, number, now: clock() });

        if (draft?.cycle.id === cycleId) {
          const cycle = blank(1);
          set({ draft: { ...draft, cycle }, toast: notify(message) });
          return cycle.id;
        }

        const own = cyclesOf(data.cycles, cleaningId);
        const position = own.findIndex((cycle) => cycle.id === cycleId);
        const replacement = own.length === 1 ? blank(1) : null;
        const next = replacement ?? own[position - 1] ?? own[position + 1];
        const cycles = data.cycles.filter((cycle) => cycle.id !== cycleId);
        if (replacement) cycles.push(replacement);
        commit(
          { ...data, cycles },
          {
            toast: notify(message, {
              type: 'deleteCycle',
              cycle: target,
              index: data.cycles.indexOf(target),
              replacementId: replacement?.id ?? null,
            }),
          },
        );
        return next?.id ?? null;
      },

      deleteCleaning(cleaningId) {
        const { data, draft } = get();
        if (draft?.cleaning.id === cleaningId) {
          const name = displayName(draft.cleaning.name);
          set({ draft: null, toast: notify(`${name} excluída.`) });
          return;
        }
        const index = data.cleanings.findIndex((cleaning) => cleaning.id === cleaningId);
        const cleaning = data.cleanings[index];
        if (!cleaning) return;
        const own = data.cycles.filter((cycle) => cycle.cleaningId === cleaningId);
        commit(
          {
            ...data,
            cleanings: data.cleanings.filter((item) => item.id !== cleaningId),
            cycles: data.cycles.filter((cycle) => cycle.cleaningId !== cleaningId),
          },
          {
            toast: notify(`${displayName(cleaning.name)} excluída.`, {
              type: 'deleteCleaning',
              cleaning,
              index,
              cycles: own,
            }),
          },
        );
      },

      leaveCleaning(cleaningId) {
        const { data } = get();
        const closed = data.cleanings.some(
          (cleaning) => cleaning.id === cleaningId && cleaning.closedAt !== null,
        );
        const pending = data.cycles.some(
          (cycle) => cycle.cleaningId === cleaningId && !cycle.priceSnapshot,
        );
        if (!closed || !pending) return;
        commit({
          ...data,
          cycles: freezeCycles(data.cycles, new Set([cleaningId]), data.products),
        });
      },

      setProduct(productId, patch) {
        const { data } = get();
        // Trabalho encerrado não pode mudar de custo: copia os preços antigos antes de alterar.
        const closed = new Set(
          data.cleanings.filter((item) => item.closedAt !== null).map((item) => item.id),
        );
        commit({
          ...data,
          cycles: freezeCycles(data.cycles, closed, data.products),
          products: {
            ...data.products,
            [productId]: { ...(data.products[productId] ?? emptyPackage()), ...patch },
          },
        });
      },
      addProduct() {
        const { data } = get();
        const id = `custom-${createId()}`;
        commit({
          ...data,
          customProducts: [...data.customProducts, { id, name: '', archived: false }],
          products: { ...data.products, [id]: emptyPackage() },
        });
        return id;
      },
      renameProduct(productId, name) {
        const { data } = get();
        const customProducts = data.customProducts.map((item) =>
          item.id === productId ? { ...item, name } : item,
        );
        commit({ ...data, customProducts });
      },
      removeProduct(productId) {
        const { data, draft } = get();
        const index = data.customProducts.findIndex((item) => item.id === productId);
        const product = data.customProducts[index];
        const pack = data.products[productId];
        if (!product || !pack) return;
        const used = data.cycles.some((cycle) => getEntry(cycle, productId).quantity.trim() !== '');
        const toast = notify(`${displayName(product.name)} excluído.`, {
          type: 'removeProduct',
          product,
          index,
          pack,
        });

        // Usado em algum ciclo: só arquiva, para o histórico continuar igual.
        if (used) {
          const customProducts = data.customProducts.map((item) =>
            item.id === productId ? { ...item, archived: true } : item,
          );
          commit({ ...data, customProducts }, { toast });
          return;
        }

        const strip = <T>(record: Record<string, T>) =>
          Object.fromEntries(Object.entries(record).filter(([id]) => id !== productId));
        const cycles = data.cycles.map((cycle) => ({
          ...cycle,
          extras: strip(cycle.extras),
          priceSnapshot:
            cycle.priceSnapshot && (strip(cycle.priceSnapshot) as typeof cycle.priceSnapshot),
        }));
        commit(
          {
            ...data,
            cycles,
            customProducts: data.customProducts.filter((item) => item.id !== productId),
            products: strip(data.products) as typeof data.products,
          },
          {
            toast,
            draft: draft && {
              ...draft,
              cycle: { ...draft.cycle, extras: strip(draft.cycle.extras) },
            },
          },
        );
      },

      showMessage(message) {
        set({ toast: notify(message) });
      },
      dismissToast() {
        set({ toast: null });
      },
      undo() {
        const { toast, data } = get();
        if (!toast?.undo) return null;
        const result = restore(data, toast.undo);
        commit(result.data, { toast: null });
        return result.target;
      },

      readBackup(text) {
        return deps.backup.parse(text);
      },
      importData(data) {
        const previous = get().data;
        commit(data, {
          draft: null,
          toast: notify('Backup importado.', { type: 'import', data: previous }),
        });
      },
      downloadBackup() {
        const now = clock();
        deps.saveFile(
          `custo-piscina-${localDateStamp(now)}.json`,
          deps.backup.serialize(get().data, now),
        );
      },
      downloadCorrupted() {
        const issue = get().loadIssue;
        if (issue?.type !== 'corrupted') return;
        deps.saveFile(`custo-piscina-corrompido-${localDateStamp(clock())}.json`, issue.raw);
      },
      async copyText(text) {
        const copied = await deps.writeClipboard(text);
        set({ toast: notify(copied ? 'Resumo copiado.' : 'O navegador não deixou copiar.') });
      },

      flush() {
        autosave.flush();
      },
      reload() {
        autosave.flush();
        set(load());
      },
    };
  });
}
