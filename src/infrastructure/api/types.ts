export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  email: string;
  fullName: string;
  // The roles the user holds (the backend sends the names of its enum).
  roles: string[];
  companyId: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface ActivateAccountRequest {
  token: string;
  password: string;
}

/** Which invitation link a token belongs to. */
export type AuthLinkPurpose = "activation" | "password-reset";

/**
 * Answer of `GET /api/auth/link-status`.
 *
 * `email` lets the activation screen confirm which account is being activated;
 * `expiresAt` lets the UI explain why a link stopped working.
 */
export interface AuthLinkStatus {
  valid: boolean;
  email: string | null;
  expiresAt: string | null;
}

/**
 * The backend's `ErrorResponse`: the shape used by `api/accounts` and by every
 * 401/403. It is only one of three error bodies the API uses — the others are
 * an anonymous `{ message }` and RFC 7807 `ProblemDetails`. See
 * `src/utils/apiError.ts` for how all three are read.
 */
export interface ApiError {
  error: string;
  details?: string;
}

/**
 * The file of a format of the DGII: the content the taxpayer uploads to the
 * Office Virtual and the name that office expects. It is a contract of the
 * HTTP layer (a binary answer), not a DTO of an entity.
 */
export interface DgiiReportFile {
  blob: Blob;
  fileName: string;
}

/**
 * One line of the format 608: the number of the annulled document, the day
 * it was issued and the type of the annulment.
 *
 * The type of the annulment is the casilla of the instructivo, so it travels
 * as it comes: "01" (a pre-printed invoice deteriorated) to "10" (the loss
 * or the theft of the books).
 */
export interface Sales608RowDto {
  documentNumber: string;
  documentDate: string;
  annulmentType: string;
}

/**
 * One line of the format 606: the twenty-three fields of the instructivo, in
 * the order the instructivo gives them. The fields the domain does not carry
 * yet (the withholdings and the other taxes) come empty.
 */
export interface Sales606RowDto {
  /** 1. The RNC or the cedula of the supplier. */
  supplierIdentification: string | null;
  /** 2. The type of that identification: 1 an RNC, 2 a cedula. */
  identificationType: string;
  /** 3. The kind of goods and services bought. */
  purchaseKind: string | null;
  /** 4. The fiscal document number (the NCF). */
  documentNumber: string | null;
  /** 5. The fiscal document number a debit or credit note modifies. */
  modifiedDocumentNumber: string | null;
  /** 6. The date of the document. */
  documentDate: string;
  /** 7. The date of the payment: empty when the document was not paid. */
  paymentDate: string | null;
  /** 8. The amount invoiced in services, without taxes. */
  servicesAmount: number;
  /** 9. The amount invoiced in goods, without taxes. */
  goodsAmount: number;
  /** 10. The total invoiced (the services plus the goods). */
  totalAmount: number;
  /** 11. The ITBIS invoiced. */
  itbisInvoiced: number;
  /** 12. The ITBIS withheld. */
  itbisWithheld: number | null;
  /** 13. The ITBIS subject to proportionality (Art. 349). */
  itbisSubjectToProportionality: number | null;
  /** 14. The ITBIS taken to cost. */
  itbisTakenToCost: number | null;
  /** 15. The ITBIS to advance. */
  itbisToAdvance: number | null;
  /** 16. The ITBIS perceived in purchases (the format disables it). */
  itbisPerceivedInPurchases: number | null;
  /** 17. The type of the income tax withholding. */
  incomeTaxWithholdingType: string | null;
  /** 18. The amount of the income tax withheld. */
  incomeTaxWithheldAmount: number | null;
  /** 19. The ISR perceived in purchases (the format disables it). */
  isrPerceivedInPurchases: number | null;
  /** 20. The selective consumption tax. */
  selectiveConsumptionTax: number | null;
  /** 21. The other taxes and fees. */
  otherTaxes: number | null;
  /** 22. The legal tip. */
  legalTipAmount: number | null;
  /** 23. The form the purchase was paid in. */
  paymentMethod: string | null;
}

/**
 * One format of a period: the file the taxpayer uploads to the Office
 * Virtual, how many records it carries and the name it has.
 */
export interface DgiiFormatFileDto {
  /** "607" (the sales), "608" (the annulled documents) or "606" (the purchases). */
  format: string;
  /** How many detail lines the file carries. */
  recordCount: number;
  /** The name the Office Virtual expects for that file. */
  fileName: string;
}

/**
 * A purchase that stayed out of the file of the 606, and why.
 *
 * The accountant is the one who can fix it: the Office Virtual refuses the
 * file while the purchase is missing its fiscal document or the
 * identification of its supplier.
 */
export interface DgiiExcludedPurchaseDto {
  /** The code of the purchase in the ERP: the accountant opens it with it. */
  code: string;
  /** The fiscal document of the purchase, when it has one. */
  documentNumber: string | null;
  /** The name of the supplier. */
  supplierName: string;
  /** The identification of the supplier, when it has one. */
  supplierIdentification: string | null;
  /** Why it stayed out: a code of DgiiExclusionReason. */
  reason: string;
}

/**
 * An electronic invoice the taxpayer received that stayed out of the file of
 * the 606, and why.
 *
 * The document itself is not something the accountant fixes in the ERP, but
 * it has to know that it is not in the file: the Office Virtual refuses the
 * form while it is missing.
 */
export interface DgiiExcludedElectronicDocumentDto {
  /** The fiscal document number (the e-NCF). */
  documentNumber: string;
  /** The tax id of the issuer: the supplier of the purchase. */
  issuerTaxId: string;
  /** The day the taxpayer received the document. */
  receivedDate: string;
  /** Why it stayed out: a code of DgiiExclusionReason. */
  reason: string;
  /** The message that travels with the reading model. */
  detail: string;
}

/**
 * Why a document stays out of the file of a period. The backend sends the
 * code, not a sentence: the screen of the accountant translates it.
 */
export type DgiiExclusionReasonCode =
  | "missing-payment-method"
  | "missing-fiscal-document"
  | "missing-supplier-identification"
  | "document-does-not-read"
  | "commercial-approval-rejected";

/**
 * What is missing in a period: the purchases and the electronic documents
 * that stayed out of the file of the 606, each one with its reason.
 */
export interface DgiiPeriodMissingDto {
  purchases: DgiiExcludedPurchaseDto[];
  electronicDocuments: DgiiExcludedElectronicDocumentDto[];
}

/**
 * The summary of a period: what the taxpayer files to the DGII and what is
 * missing to file it. It carries the taxpayer that files, the period, the
 * three formats with the count of records their file carries and the name of
 * that file, and what stayed out of the file.
 */
export interface DgiiPeriodSummaryDto {
  /** The RNC (or the cedula) of the taxpayer that files the period. */
  taxpayerRnc: string;
  /** The year of the period. */
  year: number;
  /** The month of the period. */
  month: number;
  /** The three formats of the period: 607, 608 and 606. */
  formats: DgiiFormatFileDto[];
  /** What is missing to file the period. */
  missing: DgiiPeriodMissingDto;
}