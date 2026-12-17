import type {BuildConfigState} from '../types/twrp';

interface KernelConfigPanelProps {
  config: BuildConfigState;
  detectedKernelConfigs: string[];
  onChange: <K extends keyof BuildConfigState>(
    key: K,
    value: BuildConfigState[K],
  ) => void;
}

export function KernelConfigPanel({
  config,
  detectedKernelConfigs,
  onChange,
}: KernelConfigPanelProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Конфигурация ядра Linux 4.19 (msm8996)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Управление сборкой ядра из репозитория sbot110/android_kernel_sony_msm8996 и снятие блокировки prebuilt в BoardConfig.mk.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Режим сборки ядра
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              В исходном BoardConfig.mk задан TARGET_FORCE_PREBUILT_KERNEL := true
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChange('kernelBuildMode', 'inline-source')}
              className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                config.kernelBuildMode === 'inline-source'
                  ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Компиляция из исходников 4.19
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Патчит BoardConfig.mk и собирает Image.gz-dtb вместе с TWRP.
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChange('kernelBuildMode', 'prebuilt')}
              className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                config.kernelBuildMode === 'prebuilt'
                  ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Готовый prebuilt Image.gz-dtb
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Использует бинарное ядро из device/sony/dora/prebuilt/kernel419.
              </div>
            </button>
          </div>

          <div className="space-y-4 pt-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Путь к исходникам ядра (TARGET_KERNEL_SOURCE)
              </span>
              <input
                type="text"
                value={config.kernelSourcePath}
                onChange={(e) => onChange('kernelSourcePath', e.target.value)}
                className="mt-1.5 w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Конфигурация defconfig (TARGET_KERNEL_CONFIG)
              </span>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={config.kernelConfig}
                  onChange={(e) => onChange('kernelConfig', e.target.value)}
                  className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
                {detectedKernelConfigs.length > 0 && (
                  <select
                    value={
                      detectedKernelConfigs.includes(config.kernelConfig)
                        ? config.kernelConfig
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) onChange('kernelConfig', e.target.value);
                    }}
                    aria-label="Выбрать найденный defconfig"
                    className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  >
                    <option value="" disabled>
                      Найденные...
                    </option>
                    {detectedKernelConfigs.map((cfg) => (
                      <option key={cfg} value={cfg}>
                        {cfg}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </label>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Тулчейн и формат образа ядра
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Параметры компилятора и смещения загрузчика Sony Tone (msm8996)
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Компилятор ядра
              </span>
              <select
                value={config.kernelCompiler}
                onChange={(e) =>
                  onChange(
                    'kernelCompiler',
                    e.target.value as BuildConfigState['kernelCompiler'],
                  )
                }
                disabled={config.kernelBuildMode !== 'inline-source'}
                className="mt-1.5 w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:border-blue-600"
              >
                <option value="clang-r416183b">
                  AOSP Clang r416183b + GNU binutils (из twrp-12.1)
                </option>
                <option value="clang-proton">Clang + LLVM binutils</option>
                <option value="gcc-4.9">GCC 4.9 arm64 (aarch64-linux-android)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Имя выходного образа (BOARD_KERNEL_IMAGE_NAME)
              </span>
              <input
                type="text"
                value={config.kernelImageName}
                onChange={(e) => onChange('kernelImageName', e.target.value)}
                className="mt-1.5 w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-3">
              Параметры mkbootimg из tone-common/BoardConfigCommon.mk
            </div>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs font-mono">
              <dt className="text-slate-500 dark:text-slate-400">BOARD_KERNEL_BASE</dt>
              <dd className="text-slate-900 dark:text-slate-200 text-right">0x80000000</dd>
              <dt className="text-slate-500 dark:text-slate-400">BOARD_KERNEL_PAGESIZE</dt>
              <dd className="text-slate-900 dark:text-slate-200 text-right">4096</dd>
              <dt className="text-slate-500 dark:text-slate-400">BOARD_KERNEL_TAGS_OFFSET</dt>
              <dd className="text-slate-900 dark:text-slate-200 text-right">0x01E00000</dd>
              <dt className="text-slate-500 dark:text-slate-400">BOARD_RAMDISK_OFFSET</dt>
              <dd className="text-slate-900 dark:text-slate-200 text-right">0x02000000</dd>
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}
