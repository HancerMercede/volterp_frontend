import { API_CONFIG } from "../api/config";
import { fetchWithAuth, fetchWithAuthJson } from "./fetchWithAuth";
import type {
  CreateJournalEntryRequest,
  JournalEntryDto,
  PagedResult,
  UpdateJournalEntryRequest,
} from "../../domain/types";

export const journalEntryService = {
  async getJournalEntries(
    pageNumber: number = 1,
    pageSize: number = 10,
  ): Promise<PagedResult<JournalEntryDto>> {
    const params = new URLSearchParams({
      pageNumber: String(pageNumber),
      pageSize: String(pageSize),
    });
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.JOURNAL_ENTRIES}?${params}`,
    );
  },

  async getJournalEntry(id: string): Promise<JournalEntryDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.JOURNAL_ENTRIES}/${id}`,
    );
  },

  async createJournalEntry(
    request: CreateJournalEntryRequest,
  ): Promise<JournalEntryDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.JOURNAL_ENTRIES}`,
      { method: "POST", body: JSON.stringify(request) },
    );
  },

  async updateJournalEntry(
    id: string,
    request: UpdateJournalEntryRequest,
  ): Promise<JournalEntryDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.JOURNAL_ENTRIES}/${id}`,
      { method: "PUT", body: JSON.stringify(request) },
    );
  },

  async deleteJournalEntry(id: string): Promise<void> {
    await fetchWithAuth(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.JOURNAL_ENTRIES}/${id}`,
      { method: "DELETE" },
    );
  },

  async reverseJournalEntry(id: string): Promise<JournalEntryDto> {
    return fetchWithAuthJson(
      `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.JOURNAL_ENTRIES}/${id}/reverse`,
      { method: "POST" },
    );
  },
};
