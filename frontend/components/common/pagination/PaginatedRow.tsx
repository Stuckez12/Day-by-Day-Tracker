import { isValidElement } from "react";

interface PaginatedRowProps {
  data: Record<string, unknown>;
}

export default function PaginatedRow({ data }: PaginatedRowProps) {
  return (
    <tr>
      {Object.entries(data).map(([key, value]) => (
        <td key={key}>{isValidElement(value) ? value : String(value)}</td>
      ))}
    </tr>
  );
}
