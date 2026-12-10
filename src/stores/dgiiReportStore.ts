import { create } from "zustand";
import { dgiiReportService } from "../infrastructure/api/dgiiReportService";
import type {
  DgiiExcludedElectronicDocumentDto,
  DgiiExcludedPurchaseDto,
  DgiiPeriodSummaryDto,
  DgiiReportFile,
  Sales606RowDto,
  Sales608RowDto,
} from "../infrastructure/api/types";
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
  /** The rows of the 608 of the period: the documents the taxpayer annulled. */
  rows608: Sales608RowDto[];
  /** The rows of the 606 of the period: the purchases of the period. */
  rows606: Sales606RowDto[];
  /** The summary of the period: the taxpayer, the files and what is missing. */
  summary: DgiiPeriodSummaryDto | null;
  /** The purchases of the period that stayed out of the file of the 606. */
  missingPurchases: DgiiExcludedPurchaseDto[];
  /** The electronic documents that stayed out of the file of the 606. */
  missingElectronicDocuments: DgiiExcludedElectronicDocumentDto[];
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
 * chose, the rows of the three formats and what is missing to file the
 * period: the files are asked one by one, when the accountant asks for the
 * download.
 */
export const useDgiiReportStore = create<DgiiReportStore>((set, get) => ({
  year: NOW.getFullYear(),
  month: NOW.getMonth() + 1,
  rows: [],
  consumption: null,
  rows608: [],
  rows606: [],
  summary: null,
  missingPurchases: [],
  missingElectronicDocuments: [],
  loading: false,
  error: null,
  downloading: null,
  fileError: null,

  setPeriod: (year, month) =>
    set({
      year,
      month,
      rows: [],
      consumption: null,
      rows608: [],
      rows606: [],
      summary: null,
      missingPurchases: [],
      missingElectronicDocuments: [],
      error: null,
    }),

  fetchMonth: async () => {
    const { year, month } = get();
    set({ loading: true, error: null });
    try {
      // The four answers of the period are asked together, but each one comes
      // on its own: a format that does not answer does not hide the others.
      // The rows of the 607 answered alone before this screen knew about the
      // other two formats, and that has to keep working.
      const [month607, rows608, rows606, summary] = await Promise.allSettled([
        dgiiReportService.getSales607Rows(year, month),
        dgiiReportService.getSales608Rows(year, month),
        dgiiReportService.getSales606Rows(year, month),
        dgiiReportService.getPeriodSummary(year, month),
      ]);

      const rejected = [month607, rows608, rows606, summary].find(
        (answer) => answer.status === "rejected",
      );

      set({
        rows: month607.status === "fulfilled" ? month607.value.rows : [],
        consumption:
          month607.status === "fulfilled" ? month607.value.consumption : null,
        rows608: rows608.status === "fulfilled" ? rows608.value : [],
        rows606: rows606.status === "fulfilled" ? rows606.value : [],
        summary: summary.status === "fulfilled" ? summary.value : null,
        missingPurchases:
          summary.status === "fulfilled" ? summary.value.missing.purchases : [],
        missingElectronicDocuments:
          summary.status === "fulfilled"
            ? summary.value.missing.electronicDocuments
            : [],
        loading: false,
        error:
          rejected && rejected.status === "rejected"
            ? rejected.reason instanceof Error
              ? rejected.reason.message
              : "Failed to fetch the reports of the period"
            : null,
      });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch the reports of the period",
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
