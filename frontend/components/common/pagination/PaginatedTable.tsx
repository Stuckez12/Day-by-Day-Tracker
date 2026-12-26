import type { Key, ReactNode } from "react";

import PaginatedRow from "./PaginatedRow";

type Row = Record<string, unknown> & { id?: Key | null };

interface PaginatedTableProps {
  header: ReactNode;
  data: Row[] | { items: Row[] };
}

export default function PaginatedTable({ header, data }: PaginatedTableProps) {
  const rows = Array.isArray(data) ? data : data.items;

  return (
    <table>
      <thead>{header}</thead>
      <tbody>
        {rows.map((row, index) => (
          <PaginatedRow key={row.id ?? index} data={row} />
        ))}
      </tbody>
    </table>
  );
}
