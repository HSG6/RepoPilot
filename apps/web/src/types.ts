export type Repository = {
  id: number | string;
  full_name: string;
  owner?: string | { login: string; avatar_url?: string };
  name?: string;
  owner_login?: string;
  description?: string | null;
  html_url: string;
  private?: boolean;
  language?: string | null;
  stars?: number;
  stargazers_count?: number;
  forks?: number;
  watchers?: number;
  open_issues?: number;
  open_issues_count?: number;
  default_branch?: string;
  updated_at?: string;
  created_at?: string;
  visibility?: string;
  license?: { spdx_id?: string; name?: string } | null;
  topics?: string[];
  tracked?: boolean;
  favorite?: boolean;
};

export type Pagination = {
  items: unknown[];
  page?: number;
  per_page?: number;
  count?: number;
  total_count?: number;
  incomplete_results?: boolean;
  data_source?: string;
  limit_disclosure?: string;
};

export type Issue = {
  number: number;
  title: string;
  body?: string | null;
  state: string;
  html_url: string;
  user?: { login: string; avatar_url?: string };
  labels?: Array<{ name: string; color?: string }>;
  assignees?: Array<{ login: string; avatar_url?: string }>;
  milestone?: { title: string } | null;
  comments?: number;
  created_at: string;
  updated_at: string;
};

export type PullRequest = {
  number: number;
  title: string;
  body?: string | null;
  state: string;
  draft?: boolean;
  html_url: string;
  user?: { login: string; avatar_url?: string };
  head?: { ref: string; sha?: string };
  base?: { ref: string };
  labels?: Array<{ name: string; color?: string }>;
  requested_reviewers?: Array<{ login: string; avatar_url?: string }>;
  comments?: number;
  review_comments?: number;
  commits?: number;
  additions?: number;
  deletions?: number;
  changed_files?: number;
  mergeable?: boolean | null;
  mergeable_state?: string;
  created_at: string;
  updated_at: string;
};

export type HealthCheck = {
  key: string;
  title: string;
  weight: number;
  passed: boolean;
  severity: string;
  evidence: string;
  recommendation: string;
};

export type HealthReport = {
  repository: string;
  score: number;
  maximum_score: number;
  level: string;
  generated_at: string;
  default_branch: string;
  checks: HealthCheck[];
  methodology: {
    description: string;
    rules: Array<{ key: string; title: string; weight: number; evidence_type: string }>;
    limitations: string;
  };
  observed_activity: Record<string, unknown>;
};

export type Contributor = {
  login: string;
  avatar_url?: string;
  contributions: number;
  type?: string;
  pull_requests?: number;
  issues?: number;
};

export type Commit = {
  sha: string;
  html_url?: string;
  commit?: {
    message: string;
    author?: { name?: string; email?: string; date?: string };
  };
  author?: { login?: string; avatar_url?: string } | null;
};

export type Release = {
  id: number;
  tag_name: string;
  name?: string | null;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  created_at?: string;
  html_url: string;
  assets?: Array<{ name: string; download_count: number; size: number }>;
};
