import { create } from "zustand";
import { dgiiReportService } from "../infrastructure/api/dgiiReportService";
import type { DgiiReportFile } from "../infrastructure/api/types";
import type {
  DgiiFormat,
  Sales607ConsumptionSummaryDto,
  Sales607RowDto,
} from "../domain/types";

const NOW = new Date();

interface DgiiReportStore {
  /** The period the accountant chose: the year and the month of the report. */
  year: number;
  month: number;
  /** The rows of the detail of the 607 of the period. */
  rows: Sales607RowDto[];
  /** The summary of the consumption that does not go in the detail. */
  consumption: Sales607ConsumptionSummaryDto | null;
  loading: boolean;
  error: string | null;
  /** The format whose file is being downloaded, if any. */
  downloading: DgiiFormat | null;
  fileError: string | null;
  setPeriod: (year: number, month: number) => void;
  fetchMonth: () => Promise<void>;
  fetchFile: (format: DgiiFormat) => Promise<DgiiReportFile>;
  setError: (error: string | null) => void;
}

/**
 * The store of the screen of the period. It owns the period the accountant
 * chose and the rows of the 607: the files are asked one by one, when the
 * accountant asks for the download.
 */
export const useDgiiReportStore = create<DgiiReportStore>((set, get) => ({
  year: NOW.getFullYear(),
  month: NOW.getMonth() + 1,
  rows: [],
  consumption: null,
  loading: false,
  error: null,
  downloading: null,
  fileError: null,

  setPeriod: (year, month) =>
    set({ year, month, rows: [], consumption: null, error: null }),

  fetchMonth: async () => {
    const { year, month } = get();
    set({ loading: true, error: null });
    try {
      const result = await dgiiReportService.getSales607Rows(year, month);
      set({
        rows: result.rows,
        consumption: result.consumption,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch the rows of the 607",
      });
    }
  },

  fetchFile: async (format) => {
    const { year, month } = get();
    set({ downloading: format, fileError: null });
    try {
      const file = await dgiiReportService.getFormatFile(format, year, month);
      set({ downloading: null });
      return file;
    } catch (error) {
      set({
        downloading: null,
        fileError:
          error instanceof Error
            ? error.message
            : "Failed to fetch the file of the format",
      });
      throw error;
    }
  },

  setError: (error) => set({ error }),
}));
