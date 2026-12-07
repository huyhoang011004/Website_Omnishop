import { AlertCircle, CheckCircle, Clock, Flame } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { RealtimeLog } from '../dashboard.types';

interface RealtimeFeedComponentProps {
  logs: RealtimeLog[];
}

export function RealtimeFeedComponent({ logs }: RealtimeFeedComponentProps) {
  return (
    <Card className="border-slate-200/50 shadow-xs rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Flame size={16} className="text-didongviet-red animate-bounce" />
            Dòng Chảy Vận Hành Real-time Feed
          </CardTitle>
          <CardDescription className="text-xs">
            Bao gồm các giao dịch giá trị cao đột biến và các xung đột hệ thống cần xử lý gấp
          </CardDescription>
        </div>
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3.5">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start justify-between p-3 rounded-xl border border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/10 text-xs gap-4 hover:border-slate-200 dark:hover:border-slate-700 transition-all"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 p-1.5 rounded-lg ${
                    log.type === 'order'
                      ? 'bg-emerald-50 text-emerald-600'
                      : log.type === 'alert_stock'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  {log.type === 'order' ? (
                    <CheckCircle size={14} />
                  ) : (
                    <AlertCircle size={14} />
                  )}
                </div>
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    {log.text}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                    <Clock size={10} /> {log.time}
                  </span>
                </div>
              </div>
              <span
                className={`font-mono font-bold shrink-0 text-right ${
                  log.type === 'order'
                    ? 'text-slate-800 dark:text-white'
                    : 'text-red-500'
                }`}
              >
                {log.value}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
