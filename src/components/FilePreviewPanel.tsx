import {Check, Copy, Download} from 'lucide-react';
import {useState} from 'react';
import type {GeneratedFile} from '../types/twrp';

interface FilePreviewPanelProps {
  files: GeneratedFile[];
  selectedPath: string;
  onSelectPath: (path: string) => void;
  onDownloadZip: () => void;
}

export function FilePreviewPanel({
  files,
  selectedPath,
  onSelectPath,
  onDownloadZip,
}: FilePreviewPanelProps) {
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  async function handleCopy() {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopiedPath(activeFile.path);
    window.setTimeout(() => setCopiedPath(null), 1800);
  }

  function handleDownloadSingle() {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.label;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Сгенерированные файлы сборки
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Готовый набор конфигов, патчей и CI workflow. Все изменения параметров применяются мгновенно.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Скачать весь архив (.zip)</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {files.map((file) => {
            const active = file.path === activeFile?.path;
            const lineCount = file.content.split('\n').length;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => onSelectPath(file.path)}
                className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {file.path}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {lineCount} строк
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {file.description}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 flex flex-col min-w-0">
          {activeFile && (
            <>
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeFile.path}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                  >
                    {copiedPath === activeFile.path ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Копировать</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadSingle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Скачать файл</span>
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-x-auto bg-slate-950 text-slate-100 text-xs leading-relaxed font-mono max-h-[640px] overflow-y-auto">
                <pre className="whitespace-pre">
                  <code>{activeFile.content}</code>
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
