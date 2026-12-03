import { API_CONFIG } from "../api/config";
import { fetchWithAuthJson, fetchWithAuth } from "./fetchWithAuth";
import type {
  PagedResult,
  CostCenterDto,
  CostCenterRequest,
} from "../../domain/types";

export const costCenterService = {
  async getCostCenters(
    pageNumber: number = 1,
    pageSize: number = 10,
  ): Promise<PagedResult<CostCenterDto>> {
    const params = new URLSearchParams({
      pageNumber: String(pageNumber),
      pageSize: String(pageSize),
    });
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.COST_CENTERS}?${params}`,
    );
  },

  async getCostCenter(id: string): Promise<CostCenterDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.COST_CENTERS}/${id}`,
    );
  },

  async createCostCenter(costCenter: CostCenterRequest): Promise<CostCenterDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.COST_CENTERS}`,
      {
        method: "POST",
        body: JSON.stringify(costCenter),
      },
    );
  },

  async updateCostCenter(
    id: string,
    costCenter: CostCenterRequest,
  ): Promise<CostCenterDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.COST_CENTERS}/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(costCenter),
      },
    );
  },

  async deleteCostCenter(id: string): Promise<void> {
    await fetchWithAuth(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.COST_CENTERS}/${id}`,
      { method: "DELETE" },
    );
  },
};
