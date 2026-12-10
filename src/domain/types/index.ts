import type { UserStatus } from '../constants/userStatus';
import type { TaxCode } from '../constants/taxCodes';
import type {
  EcfDocumentType,
  EcfFiscalState,
} from '../constants/electronicInvoicing';

export interface Direccion {
  calle: string;
  ciudad: string;
  provincia: string;
  codigoPostal: string;
  pais: string;
}

export interface Telefono {
  numero: string;
  tipo: "movil" | "laboral" | "personal" | "emergencia";
}

export interface Auditoria {
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  errors?: string[];
}

export interface PagedResult<T> {
  rowCount: number;
  pageNumber: number;
  pageSize: number;
  pageCount: number;
  items: T[];
}

/**
 * The lifecycle of an e-CF: the first three are ours (before the document
 * exists for the DGII), the rest are the verdicts the DGII gives.
 */
export type ElectronicInvoiceStatus =
  | "Draft"
  | "Signed"
  | "Sent"
  | "InProcess"
  | "Accepted"
  | "AcceptedConditionally"
  | "Rejected"
  | "Annulled";

export interface ElectronicInvoiceDto {
  id: string;
  companyId: string;
  saleId: string;
  encf: string;
  documentType: string;
  issuerTaxId: string;
  receiverTaxId: string | null;
  subtotal: number;
  itbis: number;
  total: number;
  status: ElectronicInvoiceStatus;
  trackId: string | null;
  securityCode: string | null;
  qrUrl: string | null;
  verdictNote: string | null;
  requiresReview: boolean;
  signedAt: string | null;
  sentAt: string | null;
}

/**
 * What the tenant sees of a document: the states that are still open. A
 * closed verdict (accepted or annulled) is not one of them: there is nothing
 * left to do about it.
 */
export type SaleFiscalState =
  | "PendingEmission"
  | "InProcess"
  | "Rejected"
  | "RequiresReview";

export type FiscalStateColor =
  | "green"
  | "amber"
  | "red"
  | "grey"
  | "blue"
  | "slate";

export interface FiscalStateVocabulary {
  labelKey: string;
  color: FiscalStateColor;
}

/**
 * The vocabulary of the DGII, in one place: the label the user reads and the
 * colour that carries it. The state of the payment never shares this table.
 */
export const FISCAL_STATE_VOCABULARY: Record<
  ElectronicInvoiceStatus,
  FiscalStateVocabulary
> = {
  Draft: { labelKey: "ventas.fiscalStatus.draft", color: "slate" },
  Signed: { labelKey: "ventas.fiscalStatus.signed", color: "blue" },
  Sent: { labelKey: "ventas.fiscalStatus.sent", color: "grey" },
  InProcess: { labelKey: "ventas.fiscalStatus.inProcess", color: "grey" },
  Accepted: { labelKey: "ventas.fiscalStatus.accepted", color: "green" },
  AcceptedConditionally: {
    labelKey: "ventas.fiscalStatus.acceptedConditionally",
    color: "amber",
  },
  Rejected: { labelKey: "ventas.fiscalStatus.rejected", color: "red" },
  Annulled: { labelKey: "ventas.fiscalStatus.annulled", color: "slate" },
};

/**
 * The coarse state of a sale, in the same vocabulary. The states the DGII
 * closed share the entry of the document they come from.
 */
export const SALE_FISCAL_STATE_VOCABULARY: Record<
  SaleFiscalState,
  FiscalStateVocabulary
> = {
  PendingEmission: {
    labelKey: "ventas.fiscalStatus.pendingEmission",
    color: "blue",
  },
  InProcess: FISCAL_STATE_VOCABULARY.InProcess,
  Rejected: FISCAL_STATE_VOCABULARY.Rejected,
  RequiresReview: {
    labelKey: "ventas.fiscalStatus.requiresReview",
    color: "amber",
  },
};

export const FISCAL_STATE_PALETTE: Record<
  FiscalStateColor,
  { background: string; color: string }
> = {
  green: { background: "#D1FAE5", color: "#065F46" },
  amber: { background: "#FEF3C7", color: "#92400E" },
  red: { background: "#FEE2E2", color: "#991B1B" },
  grey: { background: "#E5E7EB", color: "#374151" },
  blue: { background: "#DBEAFE", color: "#1E40AF" },
  slate: { background: "#E2E8F0", color: "#334155" },
};

export interface SaleItemDto {
  id: string;
  productId: string;
  productName: string;
  productCategory?: string;
  productCode?: string;
  productImageUrl?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  /**
   * The tax code the backend stored with the line: the one it used to
   * compute the ITBIS of the sale. It is optional only because the sale
   * store keeps a persisted copy of the sales: a sale cached before this
   * field existed has none.
   */
  taxCode?: TaxCode;
}

/**
 * The accounting facts of the sales and of the purchases: the columns the
 * DGII formats read. They belong to the accounting module of the app, and
 * the value of each one is the casilla of the format, so the report writes
 * it without a map.
 */

/** The form a sale was paid in: the casillas 17 to 23 of the format 607. */
export type SalePaymentMethod = 17 | 18 | 19 | 20 | 21 | 22 | 23;

/** The type of income of a sale: the casilla 5 of the format 607. */
export type SaleIncomeType = 1 | 2 | 3 | 4 | 5 | 6;

/** Why a document was annulled: the casilla 3 of the format 608. */
export type AnnulmentType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** The form a purchase was paid in: the casilla 23 of the format 606. */
export type PurchasePaymentMethod = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** The kind of goods and services a purchase is: the casilla 3 of the format 606. */
export type PurchaseKind = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** What a line of a purchase is: the casillas 8 and 9 of the format 606. */
export type SupplyKind = 1 | 2;

export interface SaleDto {
  id: string;
  code: string;
  companyId: string;
  clienteId: string | null;
  clienteName: string | null;
  status: "Pending" | "Completed" | "Cancelled";
  total: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  items: SaleItemDto[];
  // Fiscal side of the sale: the backend owns the e-CF it emits for it.
  documentType?: EcfDocumentType | null;
  receptorTaxId?: string | null;
  issuerTaxId?: string | null;
  subtotal?: number | null;
  itbis?: number | null;
  electronicInvoiceId?: string | null;
  fiscalState?: EcfFiscalState | null;
  fiscalStatus?: ElectronicInvoiceStatus | null;
  fiscalNote?: string | null;
  /**
   * The accounting facts of the sale. The cashier does not see them: they
   * live in the accounting module, and the reports of the DGII read them.
   */
  paymentMethod?: SalePaymentMethod | null;
  incomeType?: SaleIncomeType | null;
  annulmentType?: AnnulmentType | null;
  annulmentDate?: string | null;
}

export interface CreateSaleItemRequest {
  productId: string;
  productName: string;
  productCategory?: string;
  productCode?: string;
  productImageUrl?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

/**
 * The document the sale leaves with. The backend issues a fiscal credit
 * (E31) when the client has a tax id and a consumer one (E32) otherwise.
 * The sale without a document (the commercial one) does not travel as null:
 * the backend does not read a null there, it reads the flag of the sale.
 */
export type TipoDocumentoVenta = "Consumer" | "FiscalCredit";

export interface CreateSaleRequest {
  companyId: string;
  clienteId: string | null;
  clienteName: string | null;
  status: "Pending" | "Completed";
  total: number;
  notes: string | null;
  items: CreateSaleItemRequest[];
  documentType?: TipoDocumentoVenta;
  /** The sale leaves without a fiscal document: the backend has the flag. */
  isCommercialInvoice?: boolean;
  /**
   * The tax id of the buyer: the sale carries it. Empty means the backend
   * resolves it from the client.
   */
  receptorTaxId?: string | null;
}

export interface UpdateSaleRequest {
  clienteId: string | null;
  clienteName: string | null;
  status: "Pending" | "Completed" | "Cancelled";
  total: number;
  notes: string | null;
  items: CreateSaleItemRequest[];
  documentType?: EcfDocumentType;
  /**
   * The tax id of the buyer: the sale carries it. Empty means the backend
   * resolves it from the client.
   */
  receptorTaxId?: string | null;
  /**
   * The accounting facts of the sale. Only the accounting module sends them:
   * the business screens do not, and a request that does not bring them
   * keeps the ones the sale already had.
   */
  paymentMethod?: SalePaymentMethod | null;
  incomeType?: SaleIncomeType | null;
}

export interface ClientDto {
  id: string;
  code: string;
  name: string;
  email: string;
  /** The RNC of the client: a fiscal credit (E31) needs it. */
  taxId?: string | null;
  phone: string;
  address: string;
  isActive: boolean;
  imageUrl?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  totalCompras?: number;
  avatar?: string;
  empresa?: string;
}

export type Client = ClientDto;

export type ClientRequest = Partial<ClientDto>;

export interface ProductDto {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string | null;
  price: number;
  /**
   * The tax code of the product: the ITBIS it pays. The API sends it (the
   * backend DTO declares it) and the backend computes the totals of the
   * sale with it. It is optional only because the product store keeps a
   * persisted copy of the catalogue: a product cached before this field
   * existed has none, and then the default of the backend applies
   * (`ItbisTasa1`).
   */
  taxCode?: TaxCode;
  stock: number;
  categoryId: string | null;
  categoryName: string | null;
  companyId: string;
  isActive: boolean;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export type Product = ProductDto;

export type ProductRequest = Partial<ProductDto>;

export interface Purchase {
  id: number;
  proveedor: string;
  producto: string;
  cantidad: number;
  total: number;
  fecha: string;
  estado: "recibida" | "pendiente" | "cancelada";
}

export interface Vendor {
  id: number;
  nombre: string;
  email: string;
  telefono: string;
  direccion: string;
  categoria: string;
  totalOrdenes: number;
  avatar: string;
}

export interface AccountingTransaction {
  id: number;
  descripcion: string;
  tipo: "ingreso" | "egreso";
  monto: number;
  fecha: string;
  categoria: string;
  estado: "conciliada" | "pendiente";
}

export interface Project {
  id: string;
  name: string;
  client: string;
  status: "InProgress" | "Completed" | "Pending";
  budget: number;
  spent: number;
  startDate: string;
  endDate: string;
  progress: number;
}

export interface CartItem {
  productId: string;
  productName: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  /** The tax code of the line: it decides the ITBIS of the line, as the backend does. */
  taxCode: TaxCode;
}

export interface SupplierDto {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  category: string;
  contactPerson: string;
  imageUrl?: string | null;
  /**
   * The RNC or cedula of the supplier: the master datum of the supplier, the
   * same as the one of the client.
   */
  taxId?: string | null;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

// Partial cubre create (viene completo del form) y update.
export type SupplierRequest = Partial<SupplierDto>;

export interface PurchaseItemDto {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  /** What the line is: a good or a service. */
  supplyKind?: SupplyKind;
}

export interface PurchaseDto {
  id: string;
  code: string;
  supplierId: string | null;
  supplierName: string;
  status: "Pending" | "Completed" | "Cancelled";
  total: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  items: PurchaseItemDto[];
  /** The identification the supplier had when the purchase was made. */
  supplierTaxId?: string | null;
  /** The fiscal document of the purchase: 11 or 13 positions. */
  ncf?: string | null;
  /** The fiscal document a debit or credit note modifies. */
  modifiedNcf?: string | null;
  /** The day the document was paid: empty when it was not paid. */
  paymentDate?: string | null;
  /** The form the purchase was paid in. */
  paymentMethod?: PurchasePaymentMethod | null;
  /** The kind of goods and services the purchase is. */
  purchaseKind?: PurchaseKind | null;
}

export type PurchaseRequest = Partial<PurchaseDto>;

export interface EmployeeDto {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  hireDate: string;
  salary: number;
  status: "Active" | "Inactive";
  workSchedule: string;
  afp: string | null;
  ars: string | null;
  nss: string | null;
  bank: string | null;
  accountNumber: string | null;
  imageUrl?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  // Extended HR fields (optional — may not be available from API)
  governmentId?: string;
  dateOfBirth?: string;
  gender?: string;
  maritalStatus?: string;
  personalEmail?: string;
  personalPhone?: string;
  address?: string;
  city?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
  contractType?: string;
  location?: string;
  payFrequency?: string;
  afpNumber?: string;
  accountType?: string;
}

export type EmployeeRequest = Partial<EmployeeDto>;

export interface AccountingTransactionDto {
  id: string;
  code: string;
  description: string;
  transactionType: "Debit" | "Credit";
  amount: number;
  transactionDate: string;
  category: string;
  status: "Active" | "Pending";
  referenceNumber: string | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type AccountingTransactionRequest = Partial<AccountingTransactionDto>;

export interface CompanyDto {
  id: string;
  name: string;
  taxId: string;
  logoUrl: string | null;
  isActive: boolean;
  address: string;
  legalName: string;
  phone: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CompanyRequest = Partial<CompanyDto>;

export interface CategoryDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  companyId: string;
  isActive: boolean;
  createdAt: string;
}

export type CategoryRequest = Partial<CategoryDto>;

export interface UserDto {
  id: string;
  code: string;
  username: string;
  email: string;
  fullName: string;
  /** The roles the user holds (the backend sends the names of its enum). */
  roles: string[];
  isActive: boolean;
  status?: UserStatus;
  companyId: string;
}

/** What the caller may do: the API resolves the union of the permissions of the roles it holds. */
export interface MePermissionsDto {
  roles: string[];
  permissions: string[];
}

export interface InviteUserRequest {
  email: string;
  fullName: string;
  /** The roles the user is created with (the vocabulary of the front). */
  roles: string[];
  username?: string;
  /** The password the user starts with: the backend needs one to create it. */
  password: string;
}

export type UpdateUserRequest = Partial<UserDto>;

export type AccountType =
  | "Asset"
  | "Liability"
  | "Equity"
  | "Income"
  | "Expense";

export interface AccountDto {
  id: string;
  code: string;
  name: string;
  accountType: AccountType;
  parentId: string | null;
  isPostable: boolean;
  isActive: boolean;
  notes: string | null;
}

export type Account = AccountDto;

// The backend takes the company from the JWT: the request never carries it.
export type AccountRequest = Omit<AccountDto, "id">;

export type JournalEntryStatus = "Draft" | "Posted" | "Reversed";
export type JournalSource = "Manual" | "Sale" | "Purchase" | "Closing";

export interface JournalLineDto {
  id: string;
  accountId: string;
  debit: number;
  credit: number;
  description: string | null;
  costCenterId: string | null;
}

export interface JournalEntryDto {
  id: string;
  code: string;
  businessDate: string;
  description: string;
  status: JournalEntryStatus;
  source: JournalSource;
  sourceId: string | null;
  sourceCode: string | null;
  concurrencyToken: string;
  reversesEntryId: string | null;
  createdAt: string;
  createdBy: string | null;
  lines: JournalLineDto[];
}

export interface JournalLineRequest {
  accountId: string;
  debit?: number;
  credit?: number;
  description?: string | null;
  costCenterId?: string | null;
}

export interface CreateJournalEntryRequest {
  description: string;
  lines: JournalLineRequest[];
  businessDate?: string | null;
  status?: JournalEntryStatus;
  source?: JournalSource;
  sourceId?: string | null;
  sourceCode?: string | null;
}

export interface UpdateJournalEntryRequest {
  description: string;
  lines: JournalLineRequest[];
  concurrencyToken: string;
  businessDate?: string | null;
  status?: JournalEntryStatus;
}

export interface CostCenterDto {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  notes: string | null;
}

export type CostCenter = CostCenterDto;
export type CostCenterRequest = Omit<CostCenterDto, "id">;

export interface AccountBalanceDto {
  accountId: string;
  code: string;
  name: string;
  accountType: AccountType;
  debit: number;
  credit: number;
  balance: number;
}

export interface BalanceDto {
  from: string;
  to: string;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  accounts: AccountBalanceDto[];
}

export interface IncomeStatementLineDto {
  accountId: string;
  code: string;
  name: string;
  accountType: AccountType;
  amount: number;
}

export interface IncomeStatementDto {
  from: string;
  to: string;
  totalIncome: number;
  totalExpense: number;
  netResult: number;
  lines: IncomeStatementLineDto[];
}

export type AccountingPeriodStatus = "Open" | "Closed";

export interface AccountingPeriodDto {
  id: string;
  from: string;
  to: string;
  status: AccountingPeriodStatus;
  closedAt: string | null;
  closedBy: string | null;
  closedEntryId: string | null;
  reopenedAt: string | null;
  reopenedBy: string | null;
  reopenReason: string | null;
  createdAt: string;
}

export interface ReopenAccountingPeriodRequest {
  reason: string;
}

/**
 * The formats of the DGII the taxpayer files every month: the 607 (the
 * sales), the 608 (the annulled documents) and the 606 (the purchases).
 * They live in the accounting module: the business screens do not show them.
 */
export type DgiiFormat = "607" | "608" | "606";

/**
 * One line of the format 607: the twenty-three fields of the instructivo,
 * in the order the instructivo gives them. The fields the domain does not
 * carry yet come empty.
 */
export interface Sales607RowDto {
  /** 1. The RNC, the cedula or the passport of the buyer. */
  buyerIdentification: string | null;
  /** 2. The type of that identification: 1 an RNC, 2 a cedula, 3 a passport. */
  identificationType: string;
  /** 3. The fiscal document number (the NCF). */
  documentNumber: string;
  /** 4. The fiscal document number a debit or credit note modifies. */
  modifiedDocumentNumber: string | null;
  /** 5. The type of income. */
  incomeType: string | null;
  /** 6. The date of the document. */
  documentDate: string;
  /** 7. The date of the withholding. */
  retentionDate: string | null;
  /** 8. The amount invoiced, without taxes. */
  invoicedAmount: number;
  /** 9. The ITBIS invoiced. */
  itbisInvoiced: number;
  /** 10. The ITBIS withheld by third parties. */
  itbisWithheld: number | null;
  /** 11. The ITBIS perceived. */
  itbisPerceived: number | null;
  /** 12. The income tax withheld by third parties. */
  incomeTaxWithheld: number | null;
  /** 13. The ISR perceived. */
  isrPerceived: number | null;
  /** 14. The selective consumption tax. */
  selectiveConsumptionTax: number | null;
  /** 15. The other taxes and fees. */
  otherTaxes: number | null;
  /** 16. The legal tip. */
  legalTipAmount: number | null;
  /** 17. Cash. */
  cashAmount: number | null;
  /** 18. Cheque, transfer or deposit. */
  chequeTransferDepositAmount: number | null;
  /** 19. Debit or credit card. */
  debitCreditCardAmount: number | null;
  /** 20. The sale on credit. */
  creditSaleAmount: number | null;
  /** 21. Gift vouchers. */
  giftVoucherAmount: number | null;
  /** 22. Barter. */
  barterAmount: number | null;
  /** 23. The other forms of sale. */
  otherSaleFormsAmount: number | null;
}

/**
 * The consumption that does not go in the detail of the 607: the summary of
 * the invoices of consumption below the threshold, which the taxpayer files
 * in the module of the Office Virtual.
 */
export interface Sales607ConsumptionSummaryDto {
  count: number;
  totalAmount: number;
  itbisInvoiced: number;
}

/** A month of the format 607: the rows of the detail and the summary. */
export interface Sales607MonthDto {
  rows: Sales607RowDto[];
  consumption: Sales607ConsumptionSummaryDto;
}

/**
 * Why the taxpayer cannot bill right now. The code is what the front
 * translates: the message of the backend is in English and the screen of
 * the cashier is not.
 */
export interface FiscalBlockerDto {
  /** "certificate-missing" | "range-missing" | "range-expired" | "range-exhausted" | "range-annulled" | "range-without-expiry" */
  code: string;
  /** The message of the backend, in English: for the logs, not for the screen. */
  message: string;
  /**
   * The code of the type the blocker speaks of ("B02"), or null when it
   * speaks of no type (the certificate one). The front matches it with the
   * types of the answer: the message is never read to know the type.
   */
  documentTypeCode: string | null;
}

/** One type the taxpayer can issue on the path its sale takes today. */
export interface FiscalReadinessDocumentTypeDto {
  /** The code the taxpayer knows: "E32" in the electronic path, "B02" in the paper one. */
  code: string;
  documentType: number;
  name: string;
  isIssuable: boolean;
  remaining: number;
  rangeExpiresAt: string | null;
  /** The same codes as the blockers, or null when the type can be issued. */
  blockerCode: string | null;
  blocker: string | null;
}

/**
 * Whether the taxpayer can bill right now: the path the sale takes today
 * (electronic or paper), the certificate that signs it and the room the
 * ranges have left.
 */
export interface FiscalReadinessDto {
  /** "Electronic" | "Normal" */
  emissionMode: string;
  /** The path the sale takes right now: false in the normal mode and inside a contingency. */
  usesElectronicEmission: boolean;
  isInContingency: boolean;
  hasValidCertificate: boolean;
  certificateExpiresAt: string | null;
  isReady: boolean;
  blockers: FiscalBlockerDto[];
  documentTypes: FiscalReadinessDocumentTypeDto[];
  /**
   * The amount from which the document has to name its buyer: the rule is
   * the backend's, so the front asks instead of carrying a number of its own.
   */
  buyerTaxIdRequiredFrom?: number;
}

// Electronic invoicing (e-CF) contract. It lives in its own module because it
// is the only contract with this many entities, and it is re-exported here so
// the import surface of `domain/types` stays the same for every module.
export * from "./electronicInvoicing";
