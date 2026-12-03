import { API_CONFIG } from "../api/config";
import { fetchWithAuthJson } from "./fetchWithAuth";
import type { BalanceDto, IncomeStatementDto } from "../../domain/types";

const reportUrl = (report: string, from?: string, to?: string) => {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const query = params.toString();
  return `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACCOUNTING_REPORTS}/${report}${
    query ? `?${query}` : ""
  }`;
};

export const accountingReportsService = {
  async getBalance(from?: string, to?: string): Promise<BalanceDto> {
    return fetchWithAuthJson(reportUrl("balance", from, to));
  },

  async getIncomeStatement(
    from?: string,
    to?: string,
  ): Promise<IncomeStatementDto> {
    return fetchWithAuthJson(reportUrl("income-statement", from, to));
  },
};
