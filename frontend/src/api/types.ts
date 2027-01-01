export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
  plan: {
    code: "free" | "pro";
    name: string;
    max_concurrent_runs: number;
    max_dataset_mb: number;
    max_configs: number;
  };
  settings: { default_test_size?: number };
  created_at: string;
}

export const CATEGORIES = [
  "business",
  "education",
  "health",
  "housing",
  "science",
  "other",
] as const;

export interface Column {
  name: string;
  type: "number" | "text";
  missing: number;
  unique: number;
}

export interface Dataset {
  id: number;
  name: string;
  description: string;
  category: string;
  original_filename: string;
  size_bytes: number;
  row_count: number;
  column_count: number;
  columns: Column[];
  missing_total: number;
  created_at: string;
}
