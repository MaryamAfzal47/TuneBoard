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
