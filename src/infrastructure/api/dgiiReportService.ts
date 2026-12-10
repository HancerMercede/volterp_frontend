import { API_CONFIG } from "./config";
import { fetchWithAuth, fetchWithAuthJson } from "./fetchWithAuth";
import type { DgiiReportFile } from "./types";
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
