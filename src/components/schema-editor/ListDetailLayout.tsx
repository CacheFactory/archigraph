import type { ReactNode } from 'react';

interface ListDetailLayoutProps {
  list: ReactNode;
  detail: ReactNode;
}

export function ListDetailLayout({ list, detail }: ListDetailLayoutProps) {
  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-72 border-r border-gray-800 flex flex-col overflow-y-auto shrink-0">
        {list}
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        {detail}
      </div>
    </div>
  );
}
