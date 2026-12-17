import type {BuildConfigState} from '../types/twrp';

interface CiWorkflowPanelProps {
  config: BuildConfigState;
  onChange: <K extends keyof BuildConfigState>(
    key: K,
    value: BuildConfigState[K],
  ) => void;
  onOpenWorkflowFile: () => void;
}

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Очистка диска раннера Ubuntu 22.04',
    detail: 'Удаляет лишние SDK (.NET, Android SDK, GHC, CodeQL) и swapfile, освобождая место под дерево twrp-12.1 и ядро 4.19.',
  },
  {
    step: '02',
    title: 'Синхронизация minimal-manifest-twrp (twrp-12.1)',
    detail: 'Выполняет repo init --depth=1 и оптимизированную загрузку без истории коммитов и тегов.',
  },
  {
    step: '03',
    title: 'Клонирование 5 репозиториев sbot110',
    detail: 'Подключает device/sony/dora, tone-common, thermanager, vendor/sony и kernel/sony/msm8996-4.19.',
  },
  {
    step: '04',
    title: 'Применение оверлея prepare_twrp_tree.sh',
    detail: 'Добавляет twrp_dora.mk, BoardConfigTwrp.mk, twrp.flags и отключает TARGET_FORCE_PREBUILT_KERNEL.',
  },
  {
    step: '05',
    title: 'Компиляция mka recoveryimage и выгрузка .img',
    detail: 'Собирает recovery.img вместе с ядром 4.19, считает SHA-256 и публикует файл в Artifacts и Releases.',
  },
];

export function CiWorkflowPanel({
  config,
  onChange,
  onOpenWorkflowFile,
}: CiWorkflowPanelProps) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Настройка GitHub Actions CI
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Параметры облачного раннера для бесшовной сборки recovery.img на бесплатных и стандартных машинах GitHub.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWorkflowFile}
          className="px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Открыть YAML workflow
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Опции пайплайна
          </h2>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[
              {
                key: 'runnerCleanup' as const,
                title: 'Очистка диска перед repo sync',
                desc: 'Обязательно для стандартных GitHub-раннеров, чтобы избежать ошибки No space left on device.',
              },
              {
                key: 'useCcache' as const,
                title: 'Кэширование ccache между запусками',
                desc: 'Сохраняет до 10 ГБ кэша компиляции C/C++ для ускорения повторных сборок.',
              },
              {
                key: 'createGithubRelease' as const,
                title: 'Публиковать GitHub Release',
                desc: 'Автоматически создаёт релиз с recovery.img и файлом контрольной суммы SHA-256.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="py-3.5 first:pt-0 flex items-start justify-between gap-4 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config[item.key]}
                  onChange={(e) => onChange(item.key, e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 cursor-pointer shrink-0"
                />
              </label>
            ))}

            <div className="pt-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Срок хранения Artifacts (дней)
                </span>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={config.artifactRetentionDays}
                  onChange={(e) =>
                    onChange(
                      'artifactRetentionDays',
                      Math.min(90, Math.max(1, Number(e.target.value) || 30)),
                    )
                  }
                  className="mt-1.5 w-32 px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Этапы выполнения на раннере
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {PIPELINE_STEPS.map((item) => (
              <div key={item.step} className="py-3.5 first:pt-0 last:pb-0 flex gap-4">
                <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 pt-0.5 tabular-nums">
                  {item.step}
                </span>
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {item.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
