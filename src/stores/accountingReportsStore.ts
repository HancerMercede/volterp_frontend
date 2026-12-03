import { create } from "zustand";
import { accountingReportsService } from "../infrastructure/api/accountingReportsService";
import type { BalanceDto, IncomeStatementDto } from "../domain/types";

interface AccountingReportsStore {
  balance: BalanceDto | null;
  incomeStatement: IncomeStatementDto | null;
  loading: boolean;
  error: string | null;
  fetchBalance: (from?: string, to?: string) => Promise<void>;
  fetchIncomeStatement: (from?: string, to?: string) => Promise<void>;
  setError: (error: string | null) => void;
}

export const useAccountingReportsStore = create<AccountingReportsStore>((set) => ({
  balance: null,
  incomeStatement: null,
  loading: false,
  error: null,

  fetchBalance: async (from, to) => {
    set({ loading: true, error: null });
    try {
      const balance = await accountingReportsService.getBalance(from, to);
      set({ balance, loading: false });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error ? error.message : "Failed to fetch the balance",
      });
    }
  },

  fetchIncomeStatement: async (from, to) => {
    set({ loading: true, error: null });
    try {
      const incomeStatement = await accountingReportsService.getIncomeStatement(
        from,
        to,
      );
      set({ incomeStatement, loading: false });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch the income statement",
      });
    }
  },

  setError: (error: string | null) => set({ error }),
}));
