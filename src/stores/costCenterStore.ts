import { create } from "zustand";
import { costCenterService } from "../infrastructure/api/costCenterService";
import type { CostCenter, CostCenterRequest } from "../domain/types";

interface CostCenterStore {
  costCenters: CostCenter[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  pageCount: number;
  fetchCostCenters: (pageNumber?: number, pageSize?: number) => Promise<void>;
  getCostCenterById: (id: string) => Promise<CostCenter | null>;
  addCostCenter: (costCenter: CostCenterRequest) => Promise<CostCenter>;
  updateCostCenter: (
    id: string,
    data: CostCenterRequest,
  ) => Promise<CostCenter>;
  deleteCostCenter: (id: string) => Promise<void>;
  setError: (error: string | null) => void;
}

export const useCostCenterStore = create<CostCenterStore>((set) => ({
  costCenters: [],
  loading: false,
  error: null,
  totalCount: 0,
  pageCount: 0,

  fetchCostCenters: async (pageNumber = 1, pageSize = 10) => {
    set({ loading: true, error: null });
    try {
      const result = await costCenterService.getCostCenters(pageNumber, pageSize);
      set({
        costCenters: result.items,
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
            : "Failed to fetch cost centers",
      });
    }
  },

  getCostCenterById: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const costCenter = await costCenterService.getCostCenter(id);
      set({ loading: false });
      return costCenter;
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch cost center",
      });
      return null;
    }
  },

  addCostCenter: async (costCenter: CostCenterRequest) => {
    set({ loading: true, error: null });
    try {
      const newCostCenter = await costCenterService.createCostCenter(costCenter);
      set((state) => ({
        costCenters: [...state.costCenters, newCostCenter],
        totalCount: state.totalCount + 1,
        loading: false,
      }));
      return newCostCenter;
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to create cost center",
      });
      throw error;
    }
  },

  updateCostCenter: async (id: string, data: CostCenterRequest) => {
    set({ loading: true, error: null });
    try {
      const updatedCostCenter = await costCenterService.updateCostCenter(id, data);
      set((state) => ({
        costCenters: state.costCenters.map((costCenter) =>
          costCenter.id === id ? { ...costCenter, ...updatedCostCenter } : costCenter,
        ),
        loading: false,
      }));
      return updatedCostCenter;
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to update cost center",
      });
      throw error;
    }
  },

  deleteCostCenter: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await costCenterService.deleteCostCenter(id);
      set((state) => ({
        costCenters: state.costCenters.filter(
          (costCenter) => costCenter.id !== id,
        ),
        totalCount: state.totalCount - 1,
        loading: false,
      }));
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to delete cost center",
      });
      throw error;
    }
  },

  setError: (error: string | null) => set({ error }),
}));
