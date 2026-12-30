import { useEffect, useRef, type KeyboardEvent } from 'react';
import { displayName } from '../../domain/products';
import type { Cycle } from '../../domain/types';
import styles from './Header.module.css';

interface Props {
  cycles: Cycle[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAddCycle: () => void;
}

export function CycleTabs({ cycles, selectedId, onSelect, onAddCycle }: Props) {
  const tabs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    tabs.current.get(selectedId)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [selectedId]);

  const onKeyDown = (event: KeyboardEvent) => {
    const current = cycles.findIndex((cycle) => cycle.id === selectedId);
    const step: Record<string, number> = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: cycles.length - 1,
    };
    const index = step[event.key];
    if (index === undefined) return;
    event.preventDefault();
    const next = cycles[(index + cycles.length) % cycles.length];
    if (!next) return;
    onSelect(next.id);
    tabs.current.get(next.id)?.focus();
  };

  return (
    <div className={styles.tabs}>
      <div role="tablist" aria-label="Ciclos" className={styles.tablist} onKeyDown={onKeyDown}>
        {cycles.map((cycle) => (
          <button
            key={cycle.id}
            ref={(node) => {
              if (node) tabs.current.set(cycle.id, node);
              else tabs.current.delete(cycle.id);
            }}
            id={`tab-${cycle.id}`}
            type="button"
            role="tab"
            aria-selected={cycle.id === selectedId}
            aria-controls="cycle-panel"
            tabIndex={cycle.id === selectedId ? 0 : -1}
            className={styles.tab}
            onClick={() => onSelect(cycle.id)}
          >
            {displayName(cycle.name)}
          </button>
        ))}
      </div>
      <button type="button" className={styles.newTab} onClick={onAddCycle}>
        + Novo ciclo
      </button>
    </div>
  );
}
