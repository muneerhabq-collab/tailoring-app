'use client';

import { ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  action?: React.ReactNode;
}

export function Header({ title, showBack, action }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-surface-200/60">
      <div className="flex items-center justify-between h-14 px-4">
        <div className="flex items-center gap-2">
          {showBack && (
            <button
              onClick={() => router.back()}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-100 transition-colors press-effect"
            >
              <ChevronRight className="w-5 h-5 text-surface-600" />
            </button>
          )}
          <h1 className="text-lg font-bold text-surface-900">{title}</h1>
        </div>
        {action && <div>{action}</div>}
      </div>
    </header>
  );
}
