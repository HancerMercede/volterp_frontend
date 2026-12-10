import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC_DIR = join(process.cwd(), "src");
const DGII_PERIOD_DIR = join(SRC_DIR, "pages", "Contabilidad", "DgiiPeriod");
const LOCALES_DIR = join(SRC_DIR, "i18n", "locales");

const readLocale = (locale: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(LOCALES_DIR, `${locale}.json`), "utf8"));

const collectFiles = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectFiles(path));
    else if (entry.name.endsWith(".tsx")) files.push(path);
  }
  return files;
};

const collectKeys = (files: string[]): string[] => {
  const keys = new Set<string>();
  const pattern = /t\(\s*"(contabilidad\.dgiiPeriod\.[A-Za-z0-9_.]+)"/g;

  for (const file of files) {
    const content = readFileSync(file, "utf8");
    for (const match of content.matchAll(pattern)) {
      keys.add(match[1]);
    }
  }

  return [...keys].sort();
};

const resolvePath = (locale: Record<string, unknown>, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === "object"
          ? (node as Record<string, unknown>)[part]
          : undefined,
      locale,
    );

const resolveKey = (locale: Record<string, unknown>, key: string): boolean =>
  resolvePath(locale, key) !== undefined;

/**
 * The reasons why a document stays out of the file of a period travel as
 * codes. The screen of the accountant translates them, so each one needs its
 * words in the two locales.
 */
const REASON_CODES: Record<string, string> = {
  "missing-payment-method": "reasonMissingPaymentMethod",
  "missing-fiscal-document": "reasonMissingFiscalDocument",
  "missing-supplier-identification": "reasonMissingSupplierIdentification",
  "document-does-not-read": "reasonDocumentDoesNotRead",
  "commercial-approval-rejected": "reasonCommercialApprovalRejected",
};

describe("claves i18n de la pantalla del periodo", () => {
  const es = readLocale("es");
  const en = readLocale("en");
  const files = collectFiles(DGII_PERIOD_DIR);
  const keys = collectKeys(files);

  it("la pantalla del periodo usa claves de su namespace", () => {
    expect(keys.length).toBeGreaterThan(0);
  });

  it("toda clave usada existe en el locale de espanol", () => {
    expect(keys.filter((key) => !resolveKey(es, key))).toEqual([]);
  });

  it("toda clave usada existe en el locale de ingles", () => {
    expect(keys.filter((key) => !resolveKey(en, key))).toEqual([]);
  });

  it("los dos locales tienen las mismas claves del periodo", () => {
    const names = (locale: Record<string, unknown>): string[] => {
      const node = resolvePath(locale, "contabilidad.dgiiPeriod") as Record<
        string,
        unknown
      >;

      return Object.keys(node).sort();
    };

    expect(names(es)).toEqual(names(en));
  });

  it("cada motivo de exclusion tiene sus palabras en los dos locales", () => {
    for (const label of Object.values(REASON_CODES)) {
      const key = `contabilidad.dgiiPeriod.${label}`;

      expect(resolveKey(es, key)).toBe(true);
      expect(resolveKey(en, key)).toBe(true);
      expect(resolvePath(es, key)).not.toBe(resolvePath(en, key));
    }
  });
});
