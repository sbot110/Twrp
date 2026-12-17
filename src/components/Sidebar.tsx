import {
  Cpu,
  FileCode2,
  GitBranch,
  Moon,
  RotateCcw,
  Sliders,
  Sun,
  Workflow,
} from 'lucide-react';
import type {BuildConfigState} from '../types/twrp';
import type {WorkspaceSection} from './TopBar';

interface SidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  config: BuildConfigState;
  verifiedCount: number;
  totalRepos: number;
  findingsCount: number;
  filesCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onResetDefaults: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  config,
  verifiedCount,
  totalRepos,
  findingsCount,
  filesCount,
  isDark,
  onToggleTheme,
  onResetDefaults,
}: SidebarProps) {
  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    meta: string;
    Icon: typeof GitBranch;
  }> = [
    {
      id: 'repos',
      label: 'Репозитории',
      meta: `${verifiedCount}/${totalRepos}`,
      Icon: GitBranch,
    },
    {
      id: 'twrp',
      label: 'Параметры TWRP',
      meta: config.twrpBranch,
      Icon: Sliders,
    },
    {
      id: 'kernel',
      label: 'Ядро 4.19',
      meta: config.kernelBuildMode === 'inline-source' ? 'Из исходников' : 'Prebuilt',
      Icon: Cpu,
    },
    {
      id: 'ci',
      label: 'GitHub Actions',
      meta: `${findingsCount} заметок`,
      Icon: Workflow,
    },
    {
      id: 'files',
      label: 'Файлы сборки',
      meta: `${filesCount} файлов`,
      Icon: FileCode2,
    },
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Целевое устройство
          </div>
          <div className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Sony {config.deviceModel}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-mono">
            {config.deviceCodename} · msm8996 · {config.twrpBranch}
          </div>
        </div>

        <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1" aria-label="Боковая навигация">
          {navItems.map(({id, label, meta, Icon}) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSection(id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                  {meta}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{isDark ? 'Светлая' : 'Тёмная'}</span>
        </button>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          title="Сбросить настройки к базовым значениям для dora"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Сброс</span>
        </button>
      </div>
    </aside>
  );
}
