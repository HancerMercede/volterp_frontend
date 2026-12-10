import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { DgiiPeriod } from "../../pages/Contabilidad/DgiiPeriod/DgiiPeriod";
import { dgiiReportService } from "../../infrastructure/api/dgiiReportService";
import { useDgiiReportStore } from "../../stores/dgiiReportStore";
import { usePermissionStore } from "../../stores/permissionStore";
import type { Sales607RowDto } from "../../domain/types";
import type {
  DgiiPeriodSummaryDto,
  Sales606RowDto,
  Sales608RowDto,
} from "../../infrastructure/api/types";

vi.mock("../../infrastructure/api/dgiiReportService", () => ({
  dgiiReportService: {
    getSales607Rows: vi.fn(),
    getSales608Rows: vi.fn(),
    getSales606Rows: vi.fn(),
    getPeriodSummary: vi.fn(),
    getFormatFile: vi.fn(),
  },
}));

const service = vi.mocked(dgiiReportService);

const ROW: Sales607RowDto = {
  buyerIdentification: "101500018",
  identificationType: "1",
  documentNumber: "B0100000001",
  modifiedDocumentNumber: null,
  incomeType: "1",
  documentDate: "2026-11-02",
  retentionDate: null,
  invoicedAmount: 1500,
  itbisInvoiced: 228,
  itbisWithheld: null,
  itbisPerceived: null,
  incomeTaxWithheld: null,
  isrPerceived: null,
  selectiveConsumptionTax: null,
  otherTaxes: null,
  legalTipAmount: null,
  cashAmount: 1728,
  chequeTransferDepositAmount: null,
  debitCreditCardAmount: null,
  creditSaleAmount: null,
  giftVoucherAmount: null,
  barterAmount: null,
  otherSaleFormsAmount: null,
};

const ROW_608: Sales608RowDto = {
  documentNumber: "B0100000002",
  documentDate: "2026-11-05",
  annulmentType: "06",
};

const ROW_606: Sales606RowDto = {
  supplierIdentification: "102030405",
  identificationType: "1",
  purchaseKind: "11",
  documentNumber: "B0200000003",
  modifiedDocumentNumber: null,
  documentDate: "2026-11-07",
  paymentDate: "2026-11-10",
  servicesAmount: 500,
  goodsAmount: 1000,
  totalAmount: 1500,
  itbisInvoiced: 228,
  itbisWithheld: null,
  itbisSubjectToProportionality: null,
  itbisTakenToCost: null,
  itbisToAdvance: null,
  itbisPerceivedInPurchases: null,
  incomeTaxWithholdingType: null,
  incomeTaxWithheldAmount: null,
  isrPerceivedInPurchases: null,
  selectiveConsumptionTax: null,
  otherTaxes: null,
  legalTipAmount: null,
  paymentMethod: "1",
};

const SUMMARY: DgiiPeriodSummaryDto = {
  taxpayerRnc: "101500018",
  year: 2026,
  month: 11,
  formats: [
    {
      format: "607",
      recordCount: 1,
      fileName: "DGII_F_607_101500018202611.TXT",
    },
    {
      format: "608",
      recordCount: 1,
      fileName: "DGII_F_608_101500018202611.TXT",
    },
    {
      format: "606",
      recordCount: 1,
      fileName: "DGII_F_606_101500018202611.TXT",
    },
  ],
  missing: {
    purchases: [
      {
        code: "C-0001",
        documentNumber: null,
        supplierName: "Ferretería del Norte",
        supplierIdentification: null,
        reason: "missing-fiscal-document",
      },
      {
        code: "C-0002",
        documentNumber: "B0400000005",
        supplierName: "Taller del Sur",
        supplierIdentification: null,
        reason: "missing-supplier-identification",
      },
      {
        code: "C-0003",
        documentNumber: "B0400000006",
        supplierName: "Distribuidora del Este",
        supplierIdentification: "104050607",
        reason: "commercial-approval-rejected",
      },
    ],
    electronicDocuments: [
      {
        documentNumber: "B0300000004",
        issuerTaxId: "102030406",
        receivedDate: "2026-11-09",
        reason: "document-does-not-read",
        detail: "The signature of the document does not verify.",
      },
    ],
  },
};

const YEAR = 2026;
const MONTH = 11;

const renderScreen = () =>
  render(
    <MemoryRouter>
      <DgiiPeriod />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useDgiiReportStore.setState({
    year: YEAR,
    month: MONTH,
    rows: [],
    consumption: null,
    rows608: [],
    rows606: [],
    summary: null,
    missingPurchases: [],
    missingElectronicDocuments: [],
    loading: false,
    error: null,
    downloading: null,
    fileError: null,
  });
  service.getSales607Rows.mockResolvedValue({
    rows: [ROW],
    consumption: { count: 2, totalAmount: 300, itbisInvoiced: 45 },
  });
  service.getSales608Rows.mockResolvedValue([ROW_608]);
  service.getSales606Rows.mockResolvedValue([ROW_606]);
  service.getPeriodSummary.mockResolvedValue(SUMMARY);
  service.getFormatFile.mockResolvedValue({
    blob: new Blob(["RNC|202611|1"]),
    fileName: "DGII_F_607_130000000202611.TXT",
  });
  Object.defineProperty(URL, "createObjectURL", {
    writable: true,
    value: vi.fn(() => "blob:mock"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    writable: true,
    value: vi.fn(),
  });
});

describe("DgiiPeriod", () => {
  it("asks the backend for the rows of the 607 of the chosen month", async () => {
    renderScreen();

    await waitFor(() =>
      expect(service.getSales607Rows).toHaveBeenCalledWith(YEAR, MONTH),
    );
  });

  it("asks the backend for the rows of the 608, of the 606 and for the summary of the period", async () => {
    renderScreen();

    await waitFor(() =>
      expect(service.getSales608Rows).toHaveBeenCalledWith(YEAR, MONTH),
    );
    expect(service.getSales606Rows).toHaveBeenCalledWith(YEAR, MONTH);
    expect(service.getPeriodSummary).toHaveBeenCalledWith(YEAR, MONTH);
  });

  it("shows the rows of the 607 of the period", async () => {
    renderScreen();

    expect(await screen.findByText("B0100000001")).toBeInTheDocument();
    expect(screen.getByText("101500018")).toBeInTheDocument();
    expect(screen.getByText("2026-11-02")).toBeInTheDocument();
  });

  it("keeps showing the rows of the 607 when the summary of the period fails", async () => {
    service.getPeriodSummary.mockRejectedValue(
      new Error("The summary of the period is not available"),
    );

    renderScreen();

    // The rows of the 607 answered alone before this screen knew about the
    // other two formats: a format that does not answer does not hide them.
    expect(await screen.findByText("B0100000001")).toBeInTheDocument();
    expect(
      await screen.findByText(/The summary of the period is not available/),
    ).toBeInTheDocument();
  });

  it("shows the rows of the 608 of the period", async () => {
    renderScreen();

    expect(await screen.findByText("B0100000002")).toBeInTheDocument();
    expect(screen.getByText("2026-11-05")).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.accountingData.annulmentProductReturn"),
      ),
    ).toBeInTheDocument();
  });

  it("shows the rows of the 606 of the period", async () => {
    renderScreen();

    expect(await screen.findByText("B0200000003")).toBeInTheDocument();
    expect(screen.getByText("102030405")).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.accountingData.purchaseKindInsurance"),
      ),
    ).toBeInTheDocument();
  });

  it("shows the count of records and the name of the file of each format", async () => {
    renderScreen();

    expect(
      await screen.findByText("DGII_F_606_101500018202611.TXT"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("DGII_F_607_101500018202611.TXT"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("DGII_F_608_101500018202611.TXT"),
    ).toBeInTheDocument();
  });

  it("shows the summary of the consumption of the 607", async () => {
    renderScreen();

    expect(
      await screen.findByText(i18n.t("contabilidad.dgiiPeriod.consumptionSummary")),
    ).toBeInTheDocument();
  });

  it("offers the three files of the DGII", async () => {
    renderScreen();

    for (const format of ["607", "608", "606"]) {
      expect(
        screen.getByRole("button", {
          name: i18n.t("contabilidad.dgiiPeriod.downloadFile", { format }),
        }),
      ).toBeInTheDocument();
    }
  });

  it("downloads the file of the format and of the chosen month", async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    renderScreen();

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.dgiiPeriod.downloadFile", { format: "606" }),
      }),
    );

    await waitFor(() =>
      expect(service.getFormatFile).toHaveBeenCalledWith("606", YEAR, MONTH),
    );
    expect(click).toHaveBeenCalled();

    click.mockRestore();
  });

  it("asks again for the rows when the accountant chooses another month", async () => {
    renderScreen();
    await waitFor(() => expect(service.getSales607Rows).toHaveBeenCalled());

    const month = screen.getByLabelText(
      i18n.t("contabilidad.dgiiPeriod.month"),
    );
    await userEvent.selectOptions(month, "3");

    await waitFor(() =>
      expect(service.getSales607Rows).toHaveBeenCalledWith(YEAR, 3),
    );
    expect(service.getSales608Rows).toHaveBeenCalledWith(YEAR, 3);
    expect(service.getSales606Rows).toHaveBeenCalledWith(YEAR, 3);
    expect(service.getPeriodSummary).toHaveBeenCalledWith(YEAR, 3);
  });

  it("shows the purchases that stayed out of the file, with the reason in words", async () => {
    const { container } = renderScreen();

    expect(await screen.findByText("C-0001")).toBeInTheDocument();
    expect(screen.getByText("Ferretería del Norte")).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.dgiiPeriod.reasonMissingFiscalDocument"),
      ),
    ).toBeInTheDocument();
    expect(container.textContent).not.toContain("missing-fiscal-document");
  });

  it("translates every reason the backend sends into words", async () => {
    const { container } = renderScreen();

    await screen.findByText("C-0001");

    for (const label of [
      "contabilidad.dgiiPeriod.reasonMissingFiscalDocument",
      "contabilidad.dgiiPeriod.reasonMissingSupplierIdentification",
      "contabilidad.dgiiPeriod.reasonDocumentDoesNotRead",
      "contabilidad.dgiiPeriod.reasonCommercialApprovalRejected",
    ]) {
      expect(screen.getByText(i18n.t(label))).toBeInTheDocument();
    }

    for (const code of [
      "missing-fiscal-document",
      "missing-supplier-identification",
      "document-does-not-read",
      "commercial-approval-rejected",
    ]) {
      expect(container.textContent).not.toContain(code);
    }
  });

  it("shows the electronic documents that stayed out of the file, with the reason in words and the detail", async () => {
    const { container } = renderScreen();

    expect(await screen.findByText("B0300000004")).toBeInTheDocument();
    expect(screen.getByText("102030406")).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.dgiiPeriod.reasonDocumentDoesNotRead"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The signature of the document does not verify."),
    ).toBeInTheDocument();
    expect(container.textContent).not.toContain("document-does-not-read");
  });

  it("does not say anymore that the rows of the 608 and of the 606 are not published", async () => {
    const { container } = renderScreen();

    await screen.findByText("B0100000002");

    expect(container.textContent).not.toMatch(/not publish|no publica/i);
  });

  it("asks the permission of the accounting module", async () => {
    usePermissionStore.setState({ permissions: new Set(), status: "ready" });

    renderScreen();

    expect(
      screen.getByText(i18n.t("permissions.noPermission")),
    ).toBeInTheDocument();
    expect(service.getSales607Rows).not.toHaveBeenCalled();
  });
});
