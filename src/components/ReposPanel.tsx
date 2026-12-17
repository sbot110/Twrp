import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import type {
  CompatibilityFinding,
  RepoInspectionResult,
  RepoSpec,
} from '../types/twrp';

interface ReposPanelProps {
  repos: RepoSpec[];
  inspectionResults: RepoInspectionResult[];
  findings: CompatibilityFinding[];
  inspectedAt: string | null;
  inspectionSource: 'live' | 'fallback' | null;
  isInspecting: boolean;
  inspectError: string | null;
  onInspect: () => void;
  onUpdateRepoBranch: (id: string, branch: string) => void;
  onGoToFiles: () => void;
}

function formatIsoDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ReposPanel({
  repos,
  inspectionResults,
  findings,
  inspectedAt,
  inspectionSource,
  isInspecting,
  inspectError,
  onInspect,
  onUpdateRepoBranch,
  onGoToFiles,
}: ReposPanelProps) {
  const resultById = new Map(inspectionResults.map((r) => [r.id, r]));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Исходные репозитории и диагностика
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Проверка веток Lineageos-23.2 и kernel-4.19 через GitHub API с анализом совместимости для TWRP 12.1.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onInspect}
            disabled={isInspecting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isInspecting ? 'animate-spin' : ''}`} />
            <span>{isInspecting ? 'Проверка...' : 'Проверить репозитории'}</span>
          </button>
        </div>
      </div>

      {inspectError && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-800 dark:text-red-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <div>
            <div className="font-medium">Ошибка при проверке GitHub API</div>
            <div className="mt-0.5 text-xs opacity-90">{inspectError}</div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Подключённые источники: {repos.length} репозиториев
            {inspectedAt ? ` · Проверено ${formatIsoDate(inspectedAt)}` : ''}
            {inspectionSource === 'live' ? ' · Данные GitHub API' : ''}
          </span>
          <span className="font-mono">target: device/sony/dora</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Репозиторий</th>
                <th className="py-3 px-4">Путь в дереве</th>
                <th className="py-3 px-4">Ветка</th>
                <th className="py-3 px-4">Коммит</th>
                <th className="py-3 px-5 text-right">Состояние</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {repos.map((repo) => {
                const res = resultById.get(repo.id);
                return (
                  <tr
                    key={repo.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 align-top">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {repo.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <span>
                          {repo.owner}/{repo.repo}
                        </span>
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <span>GitHub</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      {res?.detectedFiles && res.detectedFiles.length > 0 && (
                        <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                          Файлы: {res.detectedFiles.slice(0, 4).join(' · ')}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {repo.targetPath}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <input
                        type="text"
                        value={repo.branch}
                        onChange={(e) => onUpdateRepoBranch(repo.id, e.target.value)}
                        aria-label={`Ветка для ${repo.repo}`}
                        className="w-48 px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </td>

                    <td className="py-3.5 px-4 align-top font-mono text-xs text-slate-600 dark:text-slate-400">
                      {isInspecting ? (
                        <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                      ) : res?.commitSha ? (
                        <div>
                          <div className="text-slate-900 dark:text-slate-200 font-medium">
                            {res.commitSha}
                          </div>
                          {res.commitDate && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatIsoDate(res.commitDate)}
                            </div>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>

                    <td className="py-3.5 px-5 align-top text-right whitespace-nowrap">
                      {isInspecting ? (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Проверка...
                        </span>
                      ) : res?.status === 'verified' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Проверено</span>
                        </span>
                      ) : res?.status === 'error' ? (
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400"
                          title={res.errorMessage}
                        >
                          <AlertTriangle className="w-4 h-4" />
                          <span>Ошибка</span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Ожидает проверки
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Диагностика совместимости LineageOS 23.2 и TWRP 12.1
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Автоматические правки, которые будут применены скриптом подготовки перед запуском сборки.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToFiles}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Открыть сгенерированные файлы
          </button>
        </div>

        {isInspecting && findings.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-16 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
              />
            ))}
          </div>
        ) : findings.length === 0 ? (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-400">
            Нажмите «Проверить репозитории», чтобы проанализировать BoardConfig.mk, AndroidProducts.mk и конфиги ядра 4.19.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            {findings.map((item) => {
              const isAction = item.severity === 'action';
              const isWarn = item.severity === 'warning';
              return (
                <div key={item.id} className="p-4 sm:px-5 flex items-start gap-3.5">
                  {isAction ? (
                    <Wrench className="w-4 h-4 mt-1 shrink-0 text-blue-600 dark:text-blue-400" />
                  ) : isWarn ? (
                    <AlertTriangle className="w-4 h-4 mt-1 shrink-0 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mt-1 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        · {item.sourceRepo} ·{' '}
                        {isAction
                          ? 'Автопатч в CI'
                          : isWarn
                            ? 'Внимание'
                            : 'Совместимо'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
