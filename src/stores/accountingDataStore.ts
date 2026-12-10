import { create } from "zustand";
import { purchaseService } from "../infrastructure/api/purchaseService";
import { saleService } from "../infrastructure/api/saleService";
import type {
  PurchaseDto,
  PurchaseItemDto,
  PurchaseKind,
  PurchasePaymentMethod,
  SaleDto,
  SaleIncomeType,
  SalePaymentMethod,
} from "../domain/types";

/** The accounting facts of a sale: the columns the format 607 reads. */
export interface SaleAccountingFacts {
  paymentMethod: SalePaymentMethod | null;
  incomeType: SaleIncomeType | null;
}

/** The accounting facts of a purchase: the columns the format 606 reads. */
export interface PurchaseAccountingFacts {
  ncf: string | null;
  paymentDate: string | null;
  paymentMethod: PurchasePaymentMethod | null;
  purchaseKind: PurchaseKind | null;
  /** Each line of the purchase with what it is: a good or a service. */
  items: PurchaseItemDto[];
}

interface AccountingDataStore {
  sales: SaleDto[];
  salesTotalCount: number;
  salesLoading: boolean;
  purchases: PurchaseDto[];
  purchasesTotalCount: number;
  purchasesLoading: boolean;
  error: string | null;
  fetchSales: (pageNumber?: number, pageSize?: number) => Promise<void>;
  fetchPurchases: (pageNumber?: number, pageSize?: number) => Promise<void>;
  saveSaleFacts: (
    sale: SaleDto,
    facts: SaleAccountingFacts,
  ) => Promise<SaleDto>;
  savePurchaseFacts: (
    purchase: PurchaseDto,
    facts: PurchaseAccountingFacts,
  ) => Promise<PurchaseDto>;
  setError: (error: string | null) => void;
}

export const useAccountingDataStore = create<AccountingDataStore>((set) => ({
  sales: [],
  salesTotalCount: 0,
  salesLoading: false,
  purchases: [],
  purchasesTotalCount: 0,
  purchasesLoading: false,
  error: null,

  fetchSales: async (pageNumber = 1, pageSize = 10) => {
    set({ salesLoading: true, error: null });
    try {
      const result = await saleService.getSales(pageNumber, pageSize);
      set({
        sales: result.items,
        salesTotalCount: result.rowCount,
        salesLoading: false,
      });
    } catch (error) {
      set({
        salesLoading: false,
        error:
          error instanceof Error ? error.message : "Failed to fetch sales",
      });
    }
  },

  fetchPurchases: async (pageNumber = 1, pageSize = 10) => {
    set({ purchasesLoading: true, error: null });
    try {
      const result = await purchaseService.getPurchases(pageNumber, pageSize);
      set({
        purchases: result.items,
        purchasesTotalCount: result.rowCount,
        purchasesLoading: false,
      });
    } catch (error) {
      set({
        purchasesLoading: false,
        error:
          error instanceof Error ? error.message : "Failed to fetch purchases",
      });
    }
  },

  // The update of a sale replaces the whole sale, so the request carries it
  // back with the facts corrected: the accounting module is the one that
  // knows about them.
  saveSaleFacts: async (sale, facts) => {
    set({ error: null });
    try {
      const updated = await saleService.updateSale(sale.id, {
        clienteId: sale.clienteId,
        clienteName: sale.clienteName,
        status: sale.status,
        total: sale.total,
        notes: sale.notes,
        documentType: sale.documentType ?? undefined,
        receptorTaxId: sale.receptorTaxId,
        items: sale.items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          productCategory: item.productCategory,
          productCode: item.productCode,
          productImageUrl: item.productImageUrl,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
        })),
        paymentMethod: facts.paymentMethod,
        incomeType: facts.incomeType,
      });
      set((state) => ({
        sales: state.sales.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      }));
      return updated;
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to save the sale",
      });
      throw error;
    }
  },

  // The same rule for a purchase: the request carries the purchase back with
  // the facts corrected.
  savePurchaseFacts: async (purchase, facts) => {
    set({ error: null });
    try {
      const updated = await purchaseService.updatePurchase(purchase.id, {
        supplierId: purchase.supplierId,
        supplierName: purchase.supplierName,
        status: purchase.status,
        total: purchase.total,
        notes: purchase.notes,
        code: purchase.code,
        items: facts.items,
        ncf: facts.ncf,
        paymentDate: facts.paymentDate,
        paymentMethod: facts.paymentMethod,
        purchaseKind: facts.purchaseKind,
      });
      set((state) => ({
        purchases: state.purchases.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      }));
      return updated;
    } catch (error) {
      set({
        error:
          error instanceof Error ? error.message : "Failed to save the purchase",
      });
      throw error;
    }
  },

  setError: (error: string | null) => set({ error }),
}));
