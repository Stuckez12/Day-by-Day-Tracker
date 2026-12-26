export interface BackupMetadata {
  backup_id: string;
  database_alembic_version: string;
  app_version: string;
  algorithm: string;
  verified: boolean;
  last_verified?: string | null;
  tool_used: string;
  tool_version: string;
  date_range_start: string;
  date_range_end: string;
  zip_filename: string;
  zip_path: string;
  zip_size_bytes: number;
}

export interface BackupPage {
  items: {
    id: string;
    backup_type: string;
    trigger_method: string;
    status: string;
    meta?: BackupMetadata | null;
  }[];
  page: number;
  pages: number;
}
