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
  experiment_count: number;
}

export type Task = "classification" | "regression";

export interface Experiment {
  id: number;
  name: string;
  notes: string;
  dataset: { id: number; name: string };
  task_type: Task;
  target_column: string;
  test_size: number;
  status: "draft" | "ready" | "archived";
  created_at: string;
  run_count: number;
}

export type ParamValue = string | number | null;

export interface ParamSpec {
  label: string;
  type: "int" | "float" | "choice";
  default: ParamValue;
  optional: boolean;
  min?: number;
  max?: number;
  options?: string[];
}

export type Algorithms = Record<
  string,
  { label: string; tasks: Task[]; params: Record<string, ParamSpec> }
>;

export interface Run {
  id: number;
  name: string;
  experiment: { id: number; name: string; task_type: Task };
  algorithm: string;
  hyperparams: Record<string, ParamValue>;
  status: "draft" | "ready";
  created_at: string;
}

export interface AdminUser extends User {
  dataset_count: number;
  experiment_count: number;
}

export interface Count {
  key: string;
  label: string;
  count: number;
}

export interface Summary {
  datasets: number;
  rows_stored: number;
  bytes_stored: number;
  experiments: number;
  experiments_ready: number;
  runs: number;
  runs_ready: number;
  experiments_by_status: Count[];
  runs_by_algorithm: Count[];
}

export interface Activity {
  id: number;
  action: string;
  details: { name?: string };
  created_at: string;
}
