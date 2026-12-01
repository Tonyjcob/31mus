// Store de Zustand de la mesa (ADR-0006 §2). Solo guarda el estado y pasa cada acción por `reduce`;
// los componentes leen con selectores: `useTable((s) => s.match)`.
import { create } from 'zustand';

import { reduce, type TableAction } from './reduce';
import { INITIAL_TABLE_STATE, type TableState } from './table-state';

export interface TableStore extends TableState {
  readonly dispatch: (action: TableAction, now?: number) => void;
}

export function createTableStore() {
  return create<TableStore>()((set) => ({
    ...INITIAL_TABLE_STATE,
    dispatch: (action, now = Date.now()) => {
      set((store) => reduce(store, action, now));
    },
  }));
}

export const useTable = createTableStore();
