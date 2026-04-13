/**
 * Strict CSV validation for patient bulk import.
 *
 * Multi-pass validation:
 * 1. Header validation — exact column match, no extras, no missing required
 * 2. Row-level validation — type, format, and range checks per field
 * 3. Cross-row validation — duplicate detection within the file
 * 4. Database validation — uniqueness checks against existing records
 *
 * All-or-nothing: if any row fails validation, the entire import is rejected.
 * Returns a structured error report with row numbers and field-level messages.
 */

// =============================================================================
// Column definitions
// =============================================================================

export interface PatientCsvColumn {
  name: string;
  required: boolean;
  validate: (value: string, rowIndex: number) => string | undefined;
}

const ALPHA_NAME_PATTERN = /^[a-zA-ZÀ-ÿ\s\-'.]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^(\+1)?[\d\s\-().]{10,15}$/;
const ICD10_PATTERN = /^[A-Z]\d{2}(\.\d{1,4})?$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const VALID_GENDERS = ["male", "female", "other", "unknown"] as const;
const VALID_INSURANCE_TYPES = [
  "medicare",
  "medicaid",
  "commercial",
  "self_pay",
  "other",
] as const;

function validateName(value: string, field: string): string | undefined {
  if (!value.trim()) return `${field} is required`;
  if (value.trim().length > 100)
    return `${field} must be 100 characters or fewer`;
  if (!ALPHA_NAME_PATTERN.test(value.trim()))
    return `${field} contains invalid characters (letters, spaces, hyphens, and apostrophes only)`;
  return undefined;
}

function validateDateOfBirth(value: string): string | undefined {
  if (!value.trim()) return "date_of_birth is required";
  if (!DATE_PATTERN.test(value.trim()))
    return "date_of_birth must be YYYY-MM-DD format";
  const date = new Date(value.trim());
  if (isNaN(date.getTime())) return "date_of_birth is not a valid date";
  const now = new Date();
  if (date > now) return "date_of_birth cannot be in the future";
  const age =
    (now.getTime() - date.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  if (age > 120) return "date_of_birth implies age over 120 years";
  return undefined;
}

function validateGender(value: string): string | undefined {
  if (!value.trim()) return "gender is required";
  if (!VALID_GENDERS.includes(value.trim().toLowerCase() as typeof VALID_GENDERS[number]))
    return `gender must be one of: ${VALID_GENDERS.join(", ")}`;
  return undefined;
}

/**
 * NPI Luhn check (standard NPI validation).
 * NPI is 10 digits. The first digit is always 1 or 2 (type code).
 * The last digit is a check digit computed via the Luhn algorithm
 * with the prefix "80840" prepended.
 */
function validateNpi(value: string): string | undefined {
  if (!value.trim()) return undefined; // optional
  const npi = value.trim().replace(/\D/g, "");
  if (npi.length !== 10) return "pcp_npi must be exactly 10 digits";
  // Luhn check with 80840 prefix
  const prefixed = "80840" + npi;
  let sum = 0;
  for (let i = prefixed.length - 1; i >= 0; i--) {
    let digit = parseInt(prefixed[i]!, 10);
    if ((prefixed.length - i) % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  if (sum % 10 !== 0) return "pcp_npi failed Luhn check (invalid NPI)";
  return undefined;
}

export const PATIENT_CSV_COLUMNS: PatientCsvColumn[] = [
  {
    name: "first_name",
    required: true,
    validate: (v) => validateName(v, "first_name"),
  },
  {
    name: "last_name",
    required: true,
    validate: (v) => validateName(v, "last_name"),
  },
  {
    name: "date_of_birth",
    required: true,
    validate: (v) => validateDateOfBirth(v),
  },
  {
    name: "gender",
    required: true,
    validate: (v) => validateGender(v),
  },
  {
    name: "mrn",
    required: true,
    validate: (v) => {
      if (!v.trim()) return "mrn is required";
      if (v.trim().length > 50) return "mrn must be 50 characters or fewer";
      return undefined;
    },
  },
  {
    name: "phone",
    required: false,
    validate: (v) => {
      if (!v.trim()) return undefined;
      if (!PHONE_PATTERN.test(v.trim()))
        return "phone must be a valid US phone number";
      return undefined;
    },
  },
  {
    name: "email",
    required: false,
    validate: (v) => {
      if (!v.trim()) return undefined;
      if (!EMAIL_PATTERN.test(v.trim()))
        return "email must be a valid email address";
      return undefined;
    },
  },
  {
    name: "insurance_type",
    required: false,
    validate: (v) => {
      if (!v.trim()) return undefined;
      if (
        !VALID_INSURANCE_TYPES.includes(
          v.trim().toLowerCase() as typeof VALID_INSURANCE_TYPES[number]
        )
      )
        return `insurance_type must be one of: ${VALID_INSURANCE_TYPES.join(", ")}`;
      return undefined;
    },
  },
  {
    name: "pcp_npi",
    required: false,
    validate: (v) => validateNpi(v),
  },
  {
    name: "referral_source",
    required: false,
    validate: (v) => {
      if (!v.trim()) return undefined;
      if (v.trim().length > 200)
        return "referral_source must be 200 characters or fewer";
      return undefined;
    },
  },
  {
    name: "primary_diagnosis_icd10",
    required: false,
    validate: (v) => {
      if (!v.trim()) return undefined;
      if (!ICD10_PATTERN.test(v.trim()))
        return "primary_diagnosis_icd10 must be a valid ICD-10 code (e.g., F32.1)";
      return undefined;
    },
  },
];

export const REQUIRED_HEADERS = PATIENT_CSV_COLUMNS.filter(
  (c) => c.required
).map((c) => c.name);

export const ALL_HEADERS = PATIENT_CSV_COLUMNS.map((c) => c.name);

// =============================================================================
// Validation result types
// =============================================================================

export interface CsvRowError {
  row: number;
  field: string;
  message: string;
}

export interface CsvValidationResult {
  valid: boolean;
  /** Total rows parsed (excluding header) */
  rowCount: number;
  /** All errors found across all passes */
  errors: CsvRowError[];
  /** Parsed and validated rows, only populated if valid === true */
  rows: ParsedPatientRow[];
}

export interface ParsedPatientRow {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  mrn: string;
  phone?: string;
  email?: string;
  insuranceType?: string;
  pcpNpi?: string;
  referralSource?: string;
  primaryDiagnosisIcd10?: string;
}

// =============================================================================
// CSV Parser
// =============================================================================

/**
 * Parse a CSV string into rows of key-value pairs.
 * Handles quoted fields with embedded commas and newlines.
 */
export function parseCsv(
  csvText: string
): { headers: string[]; rows: Record<string, string>[] } {
  const lines = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const result: string[][] = [];
  let current: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < lines.length; i++) {
    const char = lines[i]!;
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < lines.length && lines[i + 1] === '"') {
          field += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        current.push(field);
        field = "";
      } else if (char === "\n") {
        current.push(field);
        field = "";
        if (current.some((f) => f.trim())) {
          result.push(current);
        }
        current = [];
      } else {
        field += char;
      }
    }
  }
  // Handle last field/row
  current.push(field);
  if (current.some((f) => f.trim())) {
    result.push(current);
  }

  if (result.length === 0) return { headers: [], rows: [] };

  const headers = result[0]!.map((h) => h.trim().toLowerCase());
  const rows = result.slice(1).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = (row[i] ?? "").trim();
    });
    return obj;
  });

  return { headers, rows };
}

// =============================================================================
// Multi-pass validation
// =============================================================================

/**
 * Validate a parsed CSV for patient import.
 *
 * Pass 1: Header validation
 * Pass 2: Row-level field validation
 * Pass 3: Cross-row duplicate detection
 *
 * Database validation (Pass 4) is handled separately in the API route
 * since it requires async database queries.
 */
export function validatePatientCsv(csvText: string): CsvValidationResult {
  const errors: CsvRowError[] = [];

  // Parse
  const { headers, rows } = parseCsv(csvText);

  if (rows.length === 0) {
    return {
      valid: false,
      rowCount: 0,
      errors: [{ row: 0, field: "_file", message: "CSV contains no data rows" }],
      rows: [],
    };
  }

  // -------------------------------------------------------------------------
  // Pass 1: Header validation
  // -------------------------------------------------------------------------

  // Check for missing required headers
  for (const required of REQUIRED_HEADERS) {
    if (!headers.includes(required)) {
      errors.push({
        row: 0,
        field: required,
        message: `Missing required column: ${required}`,
      });
    }
  }

  // Check for unrecognized headers
  for (const header of headers) {
    if (!ALL_HEADERS.includes(header)) {
      errors.push({
        row: 0,
        field: header,
        message: `Unrecognized column: ${header}. Allowed columns: ${ALL_HEADERS.join(", ")}`,
      });
    }
  }

  // If header errors, stop early — row validation would be meaningless
  if (errors.length > 0) {
    return { valid: false, rowCount: rows.length, errors, rows: [] };
  }

  // -------------------------------------------------------------------------
  // Pass 2: Row-level field validation
  // -------------------------------------------------------------------------

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const rowNum = i + 2; // +2 because row 1 is headers, data starts at row 2

    for (const col of PATIENT_CSV_COLUMNS) {
      const value = row[col.name] ?? "";

      // Check required fields have values
      if (col.required && !value.trim()) {
        errors.push({
          row: rowNum,
          field: col.name,
          message: `${col.name} is required`,
        });
        continue;
      }

      // Validate non-empty values
      if (value.trim()) {
        const err = col.validate(value, rowNum);
        if (err) {
          errors.push({ row: rowNum, field: col.name, message: err });
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Pass 3: Cross-row duplicate detection
  // -------------------------------------------------------------------------

  // Check MRN uniqueness within file
  const mrnMap = new Map<string, number[]>();
  for (let i = 0; i < rows.length; i++) {
    const mrn = (rows[i]!["mrn"] ?? "").trim();
    if (mrn) {
      const existing = mrnMap.get(mrn.toLowerCase()) ?? [];
      existing.push(i + 2);
      mrnMap.set(mrn.toLowerCase(), existing);
    }
  }
  for (const [mrn, rowNums] of mrnMap) {
    if (rowNums.length > 1) {
      for (const rowNum of rowNums) {
        errors.push({
          row: rowNum,
          field: "mrn",
          message: `Duplicate mrn "${mrn}" found in rows: ${rowNums.join(", ")}`,
        });
      }
    }
  }

  // Check email uniqueness within file
  const emailMap = new Map<string, number[]>();
  for (let i = 0; i < rows.length; i++) {
    const email = (rows[i]!["email"] ?? "").trim();
    if (email) {
      const existing = emailMap.get(email.toLowerCase()) ?? [];
      existing.push(i + 2);
      emailMap.set(email.toLowerCase(), existing);
    }
  }
  for (const [email, rowNums] of emailMap) {
    if (rowNums.length > 1) {
      for (const rowNum of rowNums) {
        errors.push({
          row: rowNum,
          field: "email",
          message: `Duplicate email "${email}" found in rows: ${rowNums.join(", ")}`,
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // Build parsed rows (only if valid)
  // -------------------------------------------------------------------------

  if (errors.length > 0) {
    return { valid: false, rowCount: rows.length, errors, rows: [] };
  }

  const parsedRows: ParsedPatientRow[] = rows.map((row) => ({
    firstName: row["first_name"]!.trim(),
    lastName: row["last_name"]!.trim(),
    dateOfBirth: row["date_of_birth"]!.trim(),
    gender: row["gender"]!.trim().toLowerCase(),
    mrn: row["mrn"]!.trim(),
    phone: row["phone"]?.trim() || undefined,
    email: row["email"]?.trim() || undefined,
    insuranceType: row["insurance_type"]?.trim().toLowerCase() || undefined,
    pcpNpi: row["pcp_npi"]?.trim() || undefined,
    referralSource: row["referral_source"]?.trim() || undefined,
    primaryDiagnosisIcd10: row["primary_diagnosis_icd10"]?.trim() || undefined,
  }));

  return { valid: true, rowCount: rows.length, errors: [], rows: parsedRows };
}

// =============================================================================
// CSV template generation
// =============================================================================

/** Generate a CSV template with headers and two example rows */
export function generatePatientCsvTemplate(): string {
  const headers = ALL_HEADERS.join(",");
  const example1 = [
    "Jane",
    "Doe",
    "1985-03-15",
    "female",
    "MRN-001",
    "555-123-4567",
    "jane.doe@example.com",
    "commercial",
    "1234567893",
    "PCP Referral",
    "F32.1",
  ].join(",");
  const example2 = [
    "John",
    "Smith",
    "1972-11-02",
    "male",
    "MRN-002",
    "",
    "",
    "medicare",
    "",
    "Self-referral",
    "F41.1",
  ].join(",");
  return `${headers}\n${example1}\n${example2}\n`;
}
