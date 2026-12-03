import { create } from "zustand";
import { accountingPeriodService } from "../infrastructure/api/accountingPeriodService";
import type { AccountingPeriodDto } from "../domain/types";

interface AccountingPeriodStore {
  periods: AccountingPeriodDto[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  pageCount: number;
  fetchAccountingPeriods: (
    pageNumber?: number,
    pageSize?: number,
  ) => Promise<void>;
  addAccountingPeriod: (period: {
    from: string;
    to: string;
  }) => Promise<AccountingPeriodDto>;
  closeAccountingPeriod: (id: string) => Promise<AccountingPeriodDto>;
  reopenAccountingPeriod: (
    id: string,
    reason: string,
  ) => Promise<AccountingPeriodDto>;
  setError: (error: string | null) => void;
}

export const useAccountingPeriodStore = create<AccountingPeriodStore>((set) => ({
  periods: [],
  loading: false,
  error: null,
  totalCount: 0,
  pageCount: 0,

  fetchAccountingPeriods: async (pageNumber = 1, pageSize = 10) => {
    set({ loading: true, error: null });
    try {
      const result = await accountingPeriodService.getAccountingPeriods(
        pageNumber,
        pageSize,
      );
      set({
        periods: result.items,
        totalCount: result.rowCount,
        pageCount: result.pageCount,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch accounting periods",
      });
    }
  },

  addAccountingPeriod: async (period) => {
    set({ error: null });
    try {
      const created = await accountingPeriodService.createAccountingPeriod(
        period,
      );
      set((state) => ({
        periods: [created, ...state.periods],
        totalCount: state.totalCount + 1,
      }));
      return created;
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to create the period",
      });
      throw error;
    }
  },

  closeAccountingPeriod: async (id) => {
    set({ error: null });
    try {
      const closed = await accountingPeriodService.closeAccountingPeriod(id);
      set((state) => ({
        periods: state.periods.map((period) =>
          period.id === id ? closed : period,
        ),
      }));
      return closed;
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to close the period",
      });
      throw error;
    }
  },

  reopenAccountingPeriod: async (id, reason) => {
    set({ error: null });
    try {
      const reopened = await accountingPeriodService.reopenAccountingPeriod(id, {
        reason,
      });
      set((state) => ({
        periods: state.periods.map((period) =>
          period.id === id ? reopened : period,
        ),
      }));
      return reopened;
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Failed to reopen the period",
      });
      throw error;
    }
  },

  setError: (error: string | null) => set({ error }),
}));
