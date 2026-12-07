import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronLeft, X } from 'lucide-react';
import type { User, UserRole } from '@/types';
import type { StoreSettings } from '@/features/settings';
import {
  DEFAULT_OPEN_GROUPS,
  SIDEBAR_MENU_GROUPS,
} from './sidebar-menu.config';

interface AdminSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  user: Pick<User, '_id' | 'name' | 'email' | 'role'>;
  sidebarCollapsed?: boolean;
  setSidebarCollapsed?: (collapsed: boolean) => void;
  settings?: StoreSettings;
}

export function AdminSidebar({
  sidebarOpen,
  setSidebarOpen,
  user,
  sidebarCollapsed = false,
  setSidebarCollapsed,
  settings,
}: AdminSidebarProps) {
  const { pathname } = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    DEFAULT_OPEN_GROUPS,
  );

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  return (
    <>
      <aside
        className={`bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0 flex flex-col justify-between transition-all duration-300 ease-in-out fixed lg:sticky top-0 lg:top-16 left-0 bottom-0 z-40 h-full lg:h-[calc(100vh-64px)] ${
          sidebarOpen
            ? 'translate-x-0 w-[280px] md:w-64 px-4 py-4'
            : '-translate-x-full lg:translate-x-0'
        } ${
          sidebarCollapsed
            ? 'lg:w-20 lg:px-2 lg:py-6'
            : 'lg:w-64 lg:px-4 lg:py-6'
        }`}
      >
        <div className="flex lg:hidden items-center justify-between pb-4 mb-2 border-b border-slate-100 dark:border-slate-800">
          <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
            Menu Điều Hành
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 no-scrollbar space-y-5 touch-pan-y">
          <div
            className={`hidden lg:flex items-center gap-2 px-3 mb-6 ${
              sidebarCollapsed ? 'lg:justify-center' : ''
            }`}
          >
            {setSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-didongviet-red transition-all flex items-center justify-center cursor-pointer"
                title={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              >
                <div
                  className={`transform transition-transform duration-300 ${
                    sidebarCollapsed ? 'rotate-180' : ''
                  }`}
                >
                  <ChevronLeft size={16} />
                </div>
              </button>
            )}
            <span
              className={`text-[11px] font-bold text-slate-400 uppercase tracking-wider transition-all duration-200 whitespace-nowrap overflow-hidden ${
                sidebarCollapsed ? 'lg:hidden' : 'opacity-100'
              }`}
            >
              Khu vực điều hành
            </span>
          </div>

          <nav className="space-y-4 pb-10 lg:pb-0">
            {SIDEBAR_MENU_GROUPS.map((group) => {
              if (group.isAdminOnly && user.role !== 'admin') return null;

              const visibleItems = group.items.filter((item) => {
                if (item.featureFlag && settings && settings[item.featureFlag] === false) {
                  return false;
                }
                if (item.allowedRoles) {
                  return item.allowedRoles.includes(user.role as UserRole);
                }
                return item.isAdminOnly !== true || user.role === 'admin';
              });
              if (visibleItems.length === 0) return null;

              const isGroupOpen = openGroups[group.groupLabel] ?? true;
              const GroupIcon = group.icon;

              return (
                <div
                  key={group.groupLabel}
                  className="pb-4 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.groupLabel)}
                    className={`w-full flex items-center text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer mb-2 py-2.5 lg:py-1.5 ${
                      sidebarCollapsed
                        ? 'lg:px-0 lg:justify-center lg:gap-0'
                        : 'px-3 justify-between gap-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                    title={group.groupLabel}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden whitespace-nowrap text-ellipsis">
                      <GroupIcon
                        size={sidebarCollapsed ? 22 : 16}
                        className={`shrink-0 transition-all ${
                          sidebarCollapsed
                            ? 'text-slate-600 dark:text-slate-300 lg:bg-slate-100 lg:dark:bg-slate-800 lg:p-1 lg:rounded-xl'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span
                        className={
                          sidebarCollapsed
                            ? 'lg:hidden'
                            : 'block text-slate-500 dark:text-slate-400'
                        }
                      >
                        {group.groupLabel}
                      </span>
                    </div>

                    <div
                      className={`transform transition-transform duration-200 shrink-0 text-slate-400 ${
                        isGroupOpen ? '' : '-rotate-90'
                      } ${sidebarCollapsed ? 'lg:hidden' : 'block'}`}
                    >
                      <ChevronDown size={12} />
                    </div>
                  </button>

                  <div
                    className={`space-y-1 transition-all duration-300 overflow-hidden ${
                      isGroupOpen
                        ? 'max-h-[600px] opacity-100 visible'
                        : 'max-h-0 opacity-0 invisible pointer-events-none'
                    }`}
                  >
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href;

                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex items-center gap-3 rounded-xl font-medium text-sm transition-all group py-3 px-4 lg:py-2.5 ${
                            sidebarCollapsed
                              ? 'lg:px-2.5 lg:justify-center'
                              : 'lg:pl-7 lg:pr-3'
                          } ${
                            isActive
                              ? 'bg-red-50 dark:bg-red-950/30 text-didongviet-red'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-didongviet-red'
                          }`}
                        >
                          <Icon
                            size={18}
                            className={`shrink-0 transition-colors ${
                              isActive
                                ? 'text-didongviet-red'
                                : 'text-slate-400 group-hover:text-didongviet-red'
                            }`}
                          />
                          <span
                            className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${
                              sidebarCollapsed ? 'lg:hidden' : 'opacity-100 w-auto'
                            }`}
                          >
                            {item.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-30 lg:hidden"
        />
      )}
    </>
  );
}
