import { API_CONFIG } from "../api/config";
import { fetchWithAuthJson } from "./fetchWithAuth";
import type {
  AccountingPeriodDto,
  PagedResult,
  ReopenAccountingPeriodRequest,
} from "../../domain/types";

export const accountingPeriodService = {
  async getAccountingPeriods(
    pageNumber: number = 1,
    pageSize: number = 10,
  ): Promise<PagedResult<AccountingPeriodDto>> {
    const params = new URLSearchParams({
      pageNumber: String(pageNumber),
      pageSize: String(pageSize),
    });
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACCOUNTING_PERIODS}?${params}`,
    );
  },

  async createAccountingPeriod(period: {
    from: string;
    to: string;
  }): Promise<AccountingPeriodDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACCOUNTING_PERIODS}`,
      { method: "POST", body: JSON.stringify(period) },
    );
  },

  async closeAccountingPeriod(id: string): Promise<AccountingPeriodDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACCOUNTING_PERIODS}/${id}/close`,
      { method: "POST" },
    );
  },

  async reopenAccountingPeriod(
    id: string,
    request: ReopenAccountingPeriodRequest,
  ): Promise<AccountingPeriodDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACCOUNTING_PERIODS}/${id}/reopen`,
      { method: "POST", body: JSON.stringify(request) },
    );
  },
};
