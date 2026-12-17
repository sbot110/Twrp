import {Download} from 'lucide-react';

export type WorkspaceSection =
  | 'repos'
  | 'twrp'
  | 'kernel'
  | 'ci'
  | 'files';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onDownloadZip: () => void;
  isExporting: boolean;
}

const NAV_ITEMS: Array<{id: WorkspaceSection; label: string}> = [
  {id: 'repos', label: 'Репозитории'},
  {id: 'twrp', label: 'Параметры TWRP'},
  {id: 'kernel', label: 'Ядро 4.19'},
  {id: 'ci', label: 'GitHub Actions'},
  {id: 'files', label: 'Файлы сборки'},
];

export function TopBar({
  activeSection,
  onSelectSection,
  onDownloadZip,
  isExporting,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#repos"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('repos');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          TWRP Build Studio
        </a>

        <nav
          aria-label="Разделы конфигурации"
          className="hidden lg:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'border-blue-600 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{isExporting ? 'Сборка архива...' : 'Скачать ZIP для CI'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
