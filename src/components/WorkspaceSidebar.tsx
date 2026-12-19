import { useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  Landmark,
  LayoutGrid,
  Map,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Scale,
  type LucideIcon,
} from 'lucide-react';
import type { WorkspaceView } from './WorkspaceBar';

export interface SidebarWorkspaceEntry {
  id: Exclude<WorkspaceView, 'overview'>;
  shortTitle: string;
  modules: { id: string; label: string }[];
}

interface WorkspaceSidebarProps {
  activeView: Exclude<WorkspaceView, 'overview'>;
  activeSubModuleId: string;
  workspaces: SidebarWorkspaceEntry[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigateView: (view: WorkspaceView, subModuleId?: string) => void;
  onSelectSubModule: (
    view: Exclude<WorkspaceView, 'overview'>,
    subModuleId: string
  ) => void;
}

const WORKSPACE_ICONS: Record<
  Exclude<WorkspaceView, 'overview'>,
  LucideIcon
> = {
  'states-budget': Map,
  indicators: BarChart3,
  'schemes-laws': Scale,
  'policy-news': Newspaper,
  'defence-roadmap': Rocket,
  'fiscal-sources': Landmark,
};

export default function WorkspaceSidebar({
  activeView,
  activeSubModuleId,
  workspaces,
  collapsed,
  onToggleCollapse,
  onNavigateView,
  onSelectSubModule,
}: WorkspaceSidebarProps) {
  const [expandedGroups, setExpandedGroups] = useState<
    Record<string, boolean>
  >(() => ({ [activeView]: true }));

  const toggleGroup = (viewId: Exclude<WorkspaceView, 'overview'>) => {
    setExpandedGroups((prev) => ({ ...prev, [viewId]: !prev[viewId] }));
  };

  return (
    <aside
      aria-label="Workspace navigation sidebar"
      className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] transition-[width] duration-200 ease-out sticky top-[84px] h-[calc(100vh-84px)] z-30 ${
        collapsed ? 'w-[64px]' : 'w-[256px]'
      }`}
    >
      {/* Top Collapse Toggle Bar */}
      <div
        className={`flex items-center border-b border-slate-200 dark:border-slate-800 px-3 py-3 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!collapsed && (
          <button
            type="button"
            onClick={() => onNavigateView('overview')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">All Workspaces</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] hover:border-[#1E3A8A]/40 transition-colors cursor-pointer"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scrollable Workspace Tree */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-1">
        {collapsed && (
          <button
            type="button"
            onClick={() => onNavigateView('overview')}
            title="Overview"
            aria-label="Go to Overview"
            className="w-full flex items-center justify-center h-10 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] transition-colors cursor-pointer mb-1"
          >
            <LayoutGrid className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {workspaces.map((ws) => {
          const Icon = WORKSPACE_ICONS[ws.id];
          const isCurrentWorkspace = activeView === ws.id;
          const isExpanded =
            !collapsed && (expandedGroups[ws.id] ?? isCurrentWorkspace);

          return (
            <div key={ws.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  if (collapsed) {
                    onNavigateView(ws.id);
                    return;
                  }
                  if (ws.modules.length === 1) {
                    onNavigateView(ws.id, ws.modules[0].id);
                  } else if (isCurrentWorkspace) {
                    toggleGroup(ws.id);
                  } else {
                    setExpandedGroups((prev) => ({ ...prev, [ws.id]: true }));
                    onNavigateView(ws.id);
                  }
                }}
                title={collapsed ? ws.shortTitle : undefined}
                aria-current={isCurrentWorkspace ? 'true' : undefined}
                aria-expanded={ws.modules.length > 1 && !collapsed ? isExpanded : undefined}
                className={`relative w-full flex items-center rounded-lg text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
                  collapsed ? 'justify-center h-10 px-0' : 'justify-between px-2.5 py-2 gap-2'
                } ${
                  isCurrentWorkspace
                    ? 'bg-[#1E3A8A]/8 dark:bg-[#2563EB]/16 text-[#1E3A8A] dark:text-[#60A5FA] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <span className="text-xs truncate">{ws.shortTitle}</span>
                  )}
                </span>
                {!collapsed && ws.modules.length > 1 && (
                  <span className="text-slate-400 shrink-0">
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </span>
                )}
              </button>

              {isExpanded && ws.modules.length > 1 && (
                <div className="pl-6 pr-1 py-1 space-y-0.5">
                  {ws.modules.map((mod) => {
                    const isModActive =
                      isCurrentWorkspace && activeSubModuleId === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => {
                          if (isCurrentWorkspace) {
                            onSelectSubModule(ws.id, mod.id);
                          } else {
                            onNavigateView(ws.id, mod.id);
                          }
                        }}
                        className={`relative w-full text-left px-2.5 py-1.5 rounded-md text-[11.5px] transition-colors cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
                          isModActive
                            ? 'text-white font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        {isModActive && (
                          <motion.span
                            layoutId="sidebar-active-submodule"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 34,
                            }}
                            className="absolute inset-0 bg-[#1E3A8A] dark:bg-[#2563EB] rounded-md"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 truncate block">
                          {mod.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Compact Counter */}
      {!collapsed && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          6 workspaces · {workspaces.reduce((s, w) => s + w.modules.length, 0)} modules
        </div>
      )}
    </aside>
  );
}
