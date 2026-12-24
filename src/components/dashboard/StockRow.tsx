import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

type StockRowProps = {
  symbol: string;
  symbolClassName: string;
  children: React.ReactNode;
};

export default function StockRow({symbol, symbolClassName, children}: StockRowProps) {
  const router = useRouter();
  const href = `/stock/${encodeURIComponent(symbol)}`;

  function handleClick(event: MouseEvent<HTMLTableRowElement>) {
    // Links and buttons in the row handle their own clicks.
    if ((event.target as Element).closest("a, button")) return;
    if (window.getSelection()?.toString()) return;

    if (event.metaKey || event.ctrlKey) {
      window.open(href, "_blank", "noopener");
    } else {
      router.push(href);
    }
  }

  return (
    <tr
      onClick={handleClick}
      className="group cursor-pointer border-b border-card-border transition-colors last:border-none hover:bg-background"
    >
      <td className={`px-2 py-3 sm:px-4 font-medium ${symbolClassName}`}>
        <Link href={href} prefetch={false} className="group-hover:underline">
          {symbol}
        </Link>
      </td>
      {children}
    </tr>
  );
}
