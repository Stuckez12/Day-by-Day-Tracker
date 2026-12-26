"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";

import Button from "@/components/common/buttons/Button";
import PageWrapper from "@/components/common/PageWrapper";
import PaginatedTable from "@/components/common/pagination/PaginatedTable";
import { BackupPage } from "@/lib/interfaces/backup";
import { getBackupsQuery, setRestoreBackupQuery } from "@/lib/queries/backup";

export default function ApplicationManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const requestedPage = Number(use(searchParams).page);
  const page = requestedPage > 0 ? requestedPage : 1;
  const [backups, setBackups] = useState<BackupPage>();

  const [savingId, setSavingId] = useState<string>();
  const [message, setMessage] = useState("");

  async function set_restore_backup(id: string) {
    if (
      !window.confirm(
        `Restore the database from backup ${id} on the next restart?`,
      )
    )
      return;

    setSavingId(id);
    setMessage("");
    const error = "Unable to set the restore point.";
    try {
      const result = await setRestoreBackupQuery(id);
      setMessage(
        result.ok ? `Backup ${id} selected for the next restart.` : error,
      );
    } catch {
      setMessage(error);
    } finally {
      setSavingId(undefined);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function get_backups() {
      const result = await getBackupsQuery(page);
      if (!ignore) setBackups(result.ok ? result.data : undefined);
    }

    get_backups();
    return () => {
      ignore = true;
    };
  }, [page]);

  const current = backups?.page === page ? backups : undefined;
  const items = current?.items ?? [];
  const pages = current?.pages ?? 0;

  return (
    <PageWrapper>
      <h1 className="my-4 text-xl font-bold">Backups</h1>
      <p role="status">{message}</p>
      {current && items.length === 0 ? (
        <p>No backups found.</p>
      ) : (
        <div className="overflow-x-auto [&_table]:w-full [&_td]:border [&_td]:border-table-border [&_td]:p-2 [&_tr:nth-child(even)]:bg-table-row-color-even">
          <PaginatedTable
            header={
              <tr className="bg-table-row-color-header text-left text-inverted-text-color [&>th]:p-2">
                <th>Backup ID</th>
                <th>Type</th>
                <th>Trigger</th>
                <th>Status</th>
                <th>Backup To</th>
                <th>Restore on restart</th>
              </tr>
            }
            data={items.map(
              ({ id, backup_type, trigger_method, status, meta }) => ({
                id,
                backup_type,
                trigger_method,
                status,
                end: meta?.date_range_end?.slice(0, 10) ?? "",
                action: (
                  <Button
                    type="button"
                    size="fit"
                    loading={savingId === id}
                    disabled={
                      !!savingId ||
                      (status !== "SUCCESS" && status !== "UPLOADED")
                    }
                    onClick={() => set_restore_backup(id)}
                  >
                    Set restore point
                  </Button>
                ),
              }),
            )}
          />
        </div>
      )}
      {current && (pages > 1 || page > 1) && (
        <nav className="my-4 flex gap-4" aria-label="Backup pages">
          {page > 1 && <Link href={`?page=${page - 1}`}>Previous</Link>}
          {page <= pages && (
            <span>
              Page {page} of {pages}
            </span>
          )}
          {page < pages && <Link href={`?page=${page + 1}`}>Next</Link>}
        </nav>
      )}
    </PageWrapper>
  );
}
