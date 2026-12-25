import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  ChevronDown,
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
  activeView: WorkspaceView;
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

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

export default function WorkspaceSidebar({
  activeView,
  activeSubModuleId,
  workspaces,
  collapsed,
  onToggleCollapse,
  onNavigateView,
  onSelectSubModule,
}: WorkspaceSidebarProps) {
  const [hoveredGroupId, setHoveredGroupId] = useState<
    Exclude<WorkspaceView, 'overview'> | null
  >(null);
  const [railHovered, setRailHovered] = useState(false);

  const groupCloseTimerRef = useRef<number | null>(null);
  const railCloseTimerRef = useRef<number | null>(null);

  const isExpandedRail = !collapsed || railHovered;

  const clearGroupTimer = () => {
    if (groupCloseTimerRef.current !== null) {
      window.clearTimeout(groupCloseTimerRef.current);
      groupCloseTimerRef.current = null;
    }
  };

  const clearRailTimer = () => {
    if (railCloseTimerRef.current !== null) {
      window.clearTimeout(railCloseTimerRef.current);
      railCloseTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearGroupTimer();
      clearRailTimer();
    };
  }, []);

  const handleRailEnter = () => {
    clearRailTimer();
    if (collapsed) setRailHovered(true);
  };

  const handleRailLeave = () => {
    clearRailTimer();
    clearGroupTimer();
    railCloseTimerRef.current = window.setTimeout(() => {
      setRailHovered(false);
      setHoveredGroupId(null);
    }, 180);
  };

  const handleGroupEnter = (id: Exclude<WorkspaceView, 'overview'>) => {
    clearGroupTimer();
    setHoveredGroupId(id);
  };

  const handleGroupLeave = (id: Exclude<WorkspaceView, 'overview'>) => {
    clearGroupTimer();
    groupCloseTimerRef.current = window.setTimeout(() => {
      setHoveredGroupId((prev) => (prev === id ? null : prev));
    }, 160);
  };

  const railContent = (
    <div
      className={`h-full flex flex-col bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 ${
        collapsed && railHovered ? 'shadow-2xl shadow-slate-950/15 dark:shadow-black/50' : ''
      }`}
    >
      {/* Top Collapse / Pin Toggle Bar */}
      <div
        className={`flex items-center border-b border-slate-200 dark:border-slate-800 px-3 py-3 shrink-0 ${
          !isExpandedRail ? 'justify-center' : 'justify-between'
        }`}
      >
        {isExpandedRail && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Workspaces
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            clearRailTimer();
            setRailHovered(false);
            onToggleCollapse();
          }}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Pin sidebar open' : 'Collapse sidebar'}
          title={collapsed ? 'Pin sidebar open' : 'Collapse sidebar'}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] hover:border-[#1E3A8A]/40 transition-colors cursor-pointer shrink-0"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scrollable Workspace Tree — hover any workspace to smoothly reveal its modules */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-1">
        {/* Persistent Overview Landing Item */}
        <button
          type="button"
          onClick={() => {
            onNavigateView('overview');
            if (collapsed) {
              setRailHovered(false);
              setHoveredGroupId(null);
            }
          }}
          title={!isExpandedRail ? 'Overview' : undefined}
          aria-label={!isExpandedRail ? 'Overview' : undefined}
          aria-current={activeView === 'overview' ? 'page' : undefined}
          className={`w-full flex items-center rounded-lg text-left transition-colors duration-150 cursor-pointer mb-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
            !isExpandedRail ? 'justify-center h-10 px-0' : 'px-2.5 py-2 gap-2.5'
          } ${
            activeView === 'overview'
              ? 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white font-semibold shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
          {isExpandedRail && (
            <span className="text-xs truncate">Overview</span>
          )}
        </button>

        <div
          aria-hidden="true"
          className="my-2 border-t border-slate-200/80 dark:border-slate-800"
        />

        {workspaces.map((ws) => {
          const Icon = WORKSPACE_ICONS[ws.id];
          const isCurrentWorkspace = activeView === ws.id;
          const isGroupOpen =
            isExpandedRail && ws.modules.length > 1 && hoveredGroupId === ws.id;

          return (
            <div
              key={ws.id}
              onMouseEnter={() => handleGroupEnter(ws.id)}
              onMouseLeave={() => handleGroupLeave(ws.id)}
              onFocus={() => handleGroupEnter(ws.id)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  handleGroupLeave(ws.id);
                }
              }}
              className="rounded-lg"
            >
              <button
                type="button"
                onClick={() => {
                  if (ws.modules.length === 1) {
                    onNavigateView(ws.id, ws.modules[0].id);
                  } else {
                    onNavigateView(ws.id);
                  }
                  if (collapsed) {
                    setRailHovered(false);
                    setHoveredGroupId(null);
                  }
                }}
                title={!isExpandedRail ? ws.shortTitle : undefined}
                aria-current={isCurrentWorkspace ? 'true' : undefined}
                aria-expanded={ws.modules.length > 1 && isExpandedRail ? isGroupOpen : undefined}
                className={`relative w-full flex items-center rounded-lg text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
                  !isExpandedRail
                    ? 'justify-center h-10 px-0'
                    : 'justify-between px-2.5 py-2 gap-2'
                } ${
                  isCurrentWorkspace
                    ? 'bg-[#1E3A8A]/10 dark:bg-[#2563EB]/20 text-[#1E3A8A] dark:text-[#60A5FA] font-semibold'
                    : isGroupOpen
                      ? 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-950 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {isExpandedRail && (
                    <span className="text-xs truncate">{ws.shortTitle}</span>
                  )}
                </span>
                {isExpandedRail && ws.modules.length > 1 && (
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ease-out ${
                      isGroupOpen ? 'rotate-180 text-[#1E3A8A] dark:text-[#60A5FA]' : ''
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>

              <AnimatePresence initial={false}>
                {isGroupOpen && (
                  <motion.div
                    key={`${ws.id}-submenu`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="pl-6 pr-1 pt-1 pb-1.5 space-y-0.5">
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
                              if (collapsed) {
                                setRailHovered(false);
                                setHoveredGroupId(null);
                              }
                            }}
                            className={`relative w-full text-left px-2.5 py-1.5 rounded-md text-[11.5px] transition-colors cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
                              isModActive
                                ? 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white font-semibold'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <span className="truncate block">{mod.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      {/* Bottom Compact Counter */}
      {isExpandedRail && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          6 workspaces · {workspaces.reduce((s, w) => s + w.modules.length, 0)} modules
        </div>
      )}
    </div>
  );

  // When unpinned (collapsed), reserve a stable 64px slot so page content NEVER shifts horizontally
  // while the hovered drawer glides smoothly over the canvas edge.
  return (
    <aside
      aria-label="Workspace navigation sidebar"
      onMouseEnter={handleRailEnter}
      onMouseLeave={handleRailLeave}
      className={`hidden lg:block shrink-0 sticky top-[84px] h-[calc(100vh-84px)] z-30 transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[64px]' : 'w-[256px]'
      }`}
    >
      <div
        className={`h-full transition-[width] duration-200 ease-out ${
          collapsed
            ? railHovered
              ? 'absolute top-0 left-0 bottom-0 w-[256px] z-40'
              : 'w-[64px]'
            : 'w-[256px]'
        }`}
      >
        {railContent}
      </div>
    </aside>
  );
}
