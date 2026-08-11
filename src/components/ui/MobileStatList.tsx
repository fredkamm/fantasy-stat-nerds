type MobileStatItem = {
  id: string;
  label: string;
  value: string;
  detail?: string;
};

type MobileStatListProps = {
  items: MobileStatItem[];
};

export function MobileStatList({ items }: MobileStatListProps) {
  return (
    <ul className="divide-y divide-(--border) rounded-lg border border-(--border) bg-(--surface) md:hidden">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex min-h-touch items-center justify-between gap-3 px-4 py-3"
        >
          <div>
            <p className="text-sm text-(--text-secondary)">{item.label}</p>
            {item.detail ? (
              <p className="text-xs text-(--text-secondary)">{item.detail}</p>
            ) : null}
          </div>
          <p className="font-semibold text-(--text-primary)">{item.value}</p>
        </li>
      ))}
    </ul>
  );
}
