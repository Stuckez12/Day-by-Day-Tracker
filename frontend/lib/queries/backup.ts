"use server";

import { getAccessToken } from "@/lib/common/auth/getAccessToken";
import { BackupPage } from "@/lib/interfaces/backup";
import { Result } from "@/lib/interfaces/common";
import { APICall, MustBeLoggedIn } from "@/lib/queries/base";

const API = new APICall(process.env.NEXTAUTH_URL!);

export async function getBackupsQuery(page: number): Promise<Result<BackupPage>> {
  const token = await getAccessToken();
  if (!token) return MustBeLoggedIn;

  return API.get<BackupPage>({
    url_path: `/v1/backup/paginated?page=${page}`,
    token,
  });
}

export async function setRestoreBackupQuery(id: string) {
  const token = await getAccessToken();
  if (!token) return MustBeLoggedIn;

  return API.post<{ detail: string }>({
    url_path: `/v1/app-management/backup/restore-to-backup/${encodeURIComponent(id)}`,
    token,
    body: {},
  });
}
