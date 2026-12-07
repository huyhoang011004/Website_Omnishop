import { Construction } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({
  title,
  description = 'Module này sẽ được triển khai ở Plan 6.',
}: PlaceholderPageProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
      <div className="h-14 w-14 rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center mb-4">
        <Construction size={28} />
      </div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
        {title}
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
        {description}
      </p>
    </div>
  );
}
