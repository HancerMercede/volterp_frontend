import { API_CONFIG } from "./config";
import { fetchWithAuth, fetchWithAuthJson } from "./fetchWithAuth";
import type {
  DgiiPeriodSummaryDto,
  DgiiReportFile,
  Sales606RowDto,
  Sales608RowDto,
} from "./types";
import type { DgiiFormat, Sales607MonthDto } from "../../domain/types";

/**
 * The files of the three formats of the DGII. The name of the route is the
 * one the backend publishes: the 607 (the sales), the 608 (the annulled
 * documents) and the 606 (the purchases).
 */
const FILE_OF_FORMAT: Record<DgiiFormat, string> = {
  "607": "sales-607.txt",
  "608": "sales-608.txt",
  "606": "sales-606.txt",
};

const periodParams = (year: number, month: number): URLSearchParams =>
  new URLSearchParams({ year: String(year), month: String(month) });

/**
 * The name the Office Virtual expects travels in the header of the answer.
 * When it does not come, the name is built with the format and the period:
 * it is the name the backend uses, without the RNC of the taxpayer.
 */
const fileNameOf = (
  contentDisposition: string | null,
  format: DgiiFormat,
  year: number,
  month: number,
): string => {
  const fallback = `DGII_F_${format}_${year}${String(month).padStart(2, "0")}.TXT`;
  if (!contentDisposition) return fallback;

  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
  if (encoded?.[1]) return decodeURIComponent(encoded[1].trim());

  const plain = /filename="?([^";]+)"?/i.exec(contentDisposition);
  return plain?.[1]?.trim() || fallback;
};

/**
 * The reports of the DGII: what the taxpayer files every month in the
 * Office Virtual. They live in the accounting module of the app.
 */
export const dgiiReportService = {
  /**
   * The rows of the detail of the 607 and the summary of the consumption
   * that does not go in them.
   */
  async getSales607Rows(
    year: number,
    month: number,
  ): Promise<Sales607MonthDto> {
    const params = periodParams(year, month);
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DGII_REPORTS}/sales-607?${params}`,
    );
  },

  /**
   * The rows of the 608: the documents the taxpayer annulled in the period,
   * with the casilla of the instructivo that says why.
   */
  async getSales608Rows(
    year: number,
    month: number,
  ): Promise<Sales608RowDto[]> {
    const params = periodParams(year, month);
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DGII_REPORTS}/sales-608?${params}`,
    );
  },

  /**
   * The rows of the 606: the purchases of the period and the electronic
   * invoices the taxpayer received, one line per fiscal document.
   */
  async getSales606Rows(
    year: number,
    month: number,
  ): Promise<Sales606RowDto[]> {
    const params = periodParams(year, month);
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DGII_REPORTS}/sales-606?${params}`,
    );
  },

  /**
   * The summary of the period: the taxpayer that files, the three formats
   * with the count of records their file carries and the name of that file,
   * and what stayed out of the file: the purchases and the electronic
   * documents that the Office Virtual would reject, with the reason of each
   * one.
   */
  async getPeriodSummary(
    year: number,
    month: number,
  ): Promise<DgiiPeriodSummaryDto> {
    const params = periodParams(year, month);
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DGII_REPORTS}/summary?${params}`,
    );
  },

  /**
   * The file of a format: the one the taxpayer uploads to the Office
   * Virtual. It comes behind the authorization of the caller, so it is
   * fetched as a blob and the screen turns it into a download.
   */
  async getFormatFile(
    format: DgiiFormat,
    year: number,
    month: number,
  ): Promise<DgiiReportFile> {
    const params = periodParams(year, month);
    const response = await fetchWithAuth(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DGII_REPORTS}/${FILE_OF_FORMAT[format]}?${params}`,
    );
    const blob = await response.blob();

    return {
      blob,
      fileName: fileNameOf(
        response.headers.get("Content-Disposition"),
        format,
        year,
        month,
      ),
    };
  },
};
