import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useAuthStore } from "./authStore";
import { supplierService } from "../infrastructure/api/supplierService";
import type { SupplierDto, SupplierRequest } from "../domain/types";

interface ProveedorStore {
  proveedores: SupplierDto[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  pageCount: number;
  fetchProveedores: (pageNumber: number, pageSize: number) => Promise<void>;
  addProveedor: (data: SupplierRequest) => Promise<void>;
  updateProveedor: (id: string, data: Partial<SupplierDto>) => Promise<void>;
  deleteProveedor: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useProveedorStore = create<ProveedorStore>()(
  persist(
    (set, get) => ({
      proveedores: [],
      loading: false,
      error: null,
      totalCount: 0,
      pageCount: 0,

      fetchProveedores: async (pageNumber = 1, pageSize = 10) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ error: "No authenticated" });
          return;
        }
        set({ loading: true, error: null });
        try {
          const result = await supplierService.getSuppliers(
            pageNumber,
            pageSize,
          );
          set({
            proveedores: result.items,
            totalCount: result.rowCount,
            pageCount: result.pageCount,
            loading: false,
          });
        } catch (err) {
          set({ error: (err as Error).message, loading: false });
        }
      },

      addProveedor: async (data) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ error: "No authenticated" });
          return;
        }
        set({ loading: true, error: null });
        try {
          const dto = await supplierService.createSupplier(data);
          set({
            proveedores: [...get().proveedores, dto],
            loading: false,
          });
        } catch (err) {
          set({ error: (err as Error).message, loading: false });
          throw err;
        }
      },

      updateProveedor: async (id, data) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ error: "No authenticated" });
          return;
        }
        set({ loading: true, error: null });
        try {
          // El backend reemplaza al proveedor entero: un request que no
          // trae el RNC deja al proveedor sin identificacion. La ficha lo
          // conserva cuando el que actualiza no lo manda (dato maestro).
          const actual = get().proveedores.find((p) => p.id === id);
          const payload =
            data.taxId === undefined
              ? { ...data, taxId: actual?.taxId ?? null }
              : data;
          const dto = await supplierService.updateSupplier(id, payload);
          set({
            proveedores: get().proveedores.map((p) => (p.id === id ? dto : p)),
            loading: false,
          });
        } catch (err) {
          set({ error: (err as Error).message, loading: false });
          throw err;
        }
      },

      deleteProveedor: async (id) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ error: "No authenticated" });
          throw new Error("No authenticated");
        }
        set({ loading: true, error: null });
        try {
          await supplierService.deleteSupplier(id);
          set({
            proveedores: get().proveedores.filter((p) => p.id !== id),
            loading: false,
          });
        } catch (err) {
          set({ error: (err as Error).message, loading: false });
          throw err;
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "proveedor-storage",
      partialize: (state) => ({ proveedores: state.proveedores }),
    },
  ),
);
