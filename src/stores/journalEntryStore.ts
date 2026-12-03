import { create } from "zustand";
import { journalEntryService } from "../infrastructure/api/journalEntryService";
import type {
  CreateJournalEntryRequest,
  JournalEntryDto,
  UpdateJournalEntryRequest,
} from "../domain/types";

interface JournalEntryStore {
  entries: JournalEntryDto[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  pageCount: number;
  selectedEntry: JournalEntryDto | null;
  fetchJournalEntries: (pageNumber?: number, pageSize?: number) => Promise<void>;
  fetchJournalEntry: (id: string) => Promise<void>;
  createJournalEntry: (
    request: CreateJournalEntryRequest,
  ) => Promise<JournalEntryDto>;
  updateJournalEntry: (
    id: string,
    request: UpdateJournalEntryRequest,
  ) => Promise<JournalEntryDto>;
  deleteJournalEntry: (id: string) => Promise<void>;
  reverseJournalEntry: (id: string) => Promise<JournalEntryDto>;
  setError: (error: string | null) => void;
}

export const useJournalEntryStore = create<JournalEntryStore>((set) => ({
  entries: [],
  loading: false,
  error: null,
  totalCount: 0,
  pageCount: 0,
  selectedEntry: null,

  fetchJournalEntries: async (pageNumber = 1, pageSize = 10) => {
    set({ loading: true, error: null });
    try {
      const result = await journalEntryService.getJournalEntries(
        pageNumber,
        pageSize,
      );
      set({
        entries: result.items,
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
            : "Failed to fetch journal entries",
      });
    }
  },

  fetchJournalEntry: async (id: string) => {
    // The detail that is on screen belongs to the entry that is being read.
    set({ loading: true, error: null, selectedEntry: null });
    try {
      const entry = await journalEntryService.getJournalEntry(id);
      set({ selectedEntry: entry, loading: false });
    } catch (error) {
      set({
        loading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch journal entry",
      });
    }
  },

  setError: (error: string | null) => set({ error }),

  createJournalEntry: async (request) => {
    set({ error: null });
    try {
      const created = await journalEntryService.createJournalEntry(request);
      set((state) => ({
        entries: [created, ...state.entries],
        totalCount: state.totalCount + 1,
      }));
      return created;
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Failed to create the journal entry",
      });
      throw error;
    }
  },

  updateJournalEntry: async (id, request) => {
    set({ error: null });
    try {
      const updated = await journalEntryService.updateJournalEntry(id, request);
      set((state) => ({
        entries: state.entries.map((entry) =>
          entry.id === id ? updated : entry,
        ),
        selectedEntry:
          state.selectedEntry?.id === id ? updated : state.selectedEntry,
      }));
      return updated;
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Failed to update the journal entry",
      });
      throw error;
    }
  },

  deleteJournalEntry: async (id) => {
    set({ error: null });
    try {
      await journalEntryService.deleteJournalEntry(id);
      set((state) => ({
        entries: state.entries.filter((entry) => entry.id !== id),
        totalCount: state.totalCount - 1,
      }));
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Failed to delete the journal entry",
      });
      throw error;
    }
  },

  reverseJournalEntry: async (id) => {
    set({ error: null });
    try {
      return await journalEntryService.reverseJournalEntry(id);
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Failed to reverse the journal entry",
      });
      throw error;
    }
  },
}));
