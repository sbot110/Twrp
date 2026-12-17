import type {BuildConfigState} from '../types/twrp';

interface TwrpConfigPanelProps {
  config: BuildConfigState;
  onChange: <K extends keyof BuildConfigState>(
    key: K,
    value: BuildConfigState[K],
  ) => void;
}

export function TwrpConfigPanel({config, onChange}: TwrpConfigPanelProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Параметры TWRP 12.1 и дерева dora
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Настройка флагов BoardConfigTwrp.mk, темы интерфейса, шифрования FBE и таблицы разделов twrp.flags.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Манифест и цель сборки
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              База minimal-manifest-twrp и идентификатор lunch для Sony Xperia X Performance
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                URL манифеста TWRP
              </span>
              <input
                type="text"
                value={config.manifestUrl}
                onChange={(e) => onChange('manifestUrl', e.target.value)}
                className="mt-1.5 w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Цель lunch
                </span>
                <select
                  value={config.lunchTarget}
                  onChange={(e) =>
                    onChange(
                      'lunchTarget',
                      e.target.value as BuildConfigState['lunchTarget'],
                    )
                  }
                  className="mt-1.5 w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                >
                  <option value="twrp_dora-eng">twrp_dora-eng</option>
                  <option value="twrp_dora-userdebug">twrp_dora-userdebug</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Тема интерфейса (TW_THEME)
                </span>
                <select
                  value={config.twTheme}
                  onChange={(e) =>
                    onChange(
                      'twTheme',
                      e.target.value as BuildConfigState['twTheme'],
                    )
                  }
                  className="mt-1.5 w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                >
                  <option value="portrait_hdpi">portrait_hdpi (1080×1920)</option>
                  <option value="portrait_mdpi">portrait_mdpi</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Формат пикселей экрана
                </span>
                <select
                  value={config.pixelFormat}
                  onChange={(e) =>
                    onChange(
                      'pixelFormat',
                      e.target.value as BuildConfigState['pixelFormat'],
                    )
                  }
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                >
                  <option value="RGBX_8888">RGBX_8888</option>
                  <option value="RGBA_8888">RGBA_8888</option>
                  <option value="BGRA_8888">BGRA_8888</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Размер раздела recovery (байты)
                </span>
                <input
                  type="number"
                  value={config.recoveryPartitionSize}
                  onChange={(e) =>
                    onChange(
                      'recoveryPartitionSize',
                      Number(e.target.value) || 67108864,
                    )
                  }
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Путь подсветки экрана (TW_BRIGHTNESS_PATH)
              </span>
              <input
                type="text"
                value={config.brightnessPath}
                onChange={(e) => onChange('brightnessPath', e.target.value)}
                className="mt-1.5 w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              />
            </label>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Функции рекавери и шифрование
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Опции дешифрования пользовательских данных, файловых систем и совместимости LineageOS 23.2
            </p>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[
              {
                key: 'includeCrypto' as const,
                title: 'Поддержка дешифрования FBE (TW_INCLUDE_CRYPTO)',
                desc: 'Включает модули расшифровки userdata и metadata decrypt для Android 12–16.',
              },
              {
                key: 'includeKeymaster' as const,
                title: 'Политика fscrypt v1 (TW_USE_FSCRYPT_POLICY)',
                desc: 'Совместимость keymaster msm8996 с шифрованием LineageOS.',
              },
              {
                key: 'useRecoveryFstabFlags' as const,
                title: 'Использовать адаптивный twrp.flags',
                desc: 'Подменяет fstab.qcom на карту разделов с поддержкой /oem как /vendor (squashfs) и USB-OTG.',
              },
              {
                key: 'qcomRtcFix' as const,
                title: 'Исправление часов Qualcomm (TARGET_RECOVERY_QCOM_RTC_FIX)',
                desc: 'Корректная дата в бэкапах на чипсетах Snapdragon 820.',
              },
              {
                key: 'includeNtfs3g' as const,
                title: 'Поддержка NTFS и exFAT (TW_INCLUDE_NTFS_3G)',
                desc: 'Чтение и запись внешних накопителей и карт памяти объёмом свыше 32 ГБ.',
              },
              {
                key: 'extraLanguages' as const,
                title: 'Дополнительные языки (включая русский)',
                desc: 'Добавляет локализации интерфейса TWRP.',
              },
              {
                key: 'excludeApex' as const,
                title: 'Исключить APEX (TW_EXCLUDE_APEX)',
                desc: 'Уменьшает размер ramdisk, чтобы уверенно уложиться в лимит 64 МБ.',
              },
              {
                key: 'includeThermanager' as const,
                title: 'Сохранить hardware/sony/thermanager в дереве',
                desc: 'Оставляет репозиторий thermanager подключённым при синхронизации.',
              },
              {
                key: 'allowMissingDependencies' as const,
                title: 'ALLOW_MISSING_DEPENDENCIES=true',
                desc: 'Обязательно при сборке в minimal-manifest-twrp без полного дерева AOSP.',
              },
            ].map((item) => {
              const checked = config[item.key];
              return (
                <label
                  key={item.key}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 cursor-pointer"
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
                    checked={checked}
                    onChange={(e) => onChange(item.key, e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 cursor-pointer shrink-0"
                  />
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
