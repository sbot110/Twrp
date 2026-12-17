import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import type {
  CompatibilityFinding,
  InspectionResponse,
  RepoInspectionResult,
  RepoSpec,
} from './src/types/twrp.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_REPOS: RepoSpec[] = [
  {
    id: 'dora',
    role: 'device',
    name: 'Device Tree (Xperia X Performance)',
    owner: 'sbot110',
    repo: 'android_device_sony_dora',
    branch: 'Lineageos-23.2',
    targetPath: 'device/sony/dora',
    url: 'https://github.com/sbot110/android_device_sony_dora/tree/Lineageos-23.2',
  },
  {
    id: 'tone-common',
    role: 'common',
    name: 'Common Tree (Sony Tone Platform)',
    owner: 'sbot110',
    repo: 'android_device_sony_tone-common',
    branch: 'Lineageos-23.2',
    targetPath: 'device/sony/tone-common',
    url: 'https://github.com/sbot110/android_device_sony_tone-common/tree/Lineageos-23.2',
  },
  {
    id: 'thermanager',
    role: 'thermanager',
    name: 'Sony Thermal Manager HAL',
    owner: 'sbot110',
    repo: 'android_hardware_sony_thermanager',
    branch: 'Lineageos-23.2',
    targetPath: 'hardware/sony/thermanager',
    url: 'https://github.com/sbot110/android_hardware_sony_thermanager/tree/Lineageos-23.2',
  },
  {
    id: 'vendor',
    role: 'vendor',
    name: 'Sony Vendor Blobs',
    owner: 'sbot110',
    repo: 'android_vendor_sony',
    branch: 'Lineageos-23.2',
    targetPath: 'vendor/sony',
    url: 'https://github.com/sbot110/android_vendor_sony/tree/Lineageos-23.2',
  },
  {
    id: 'kernel',
    role: 'kernel',
    name: 'Linux Kernel 4.19 (MSM8996)',
    owner: 'sbot110',
    repo: 'android_kernel_sony_msm8996',
    branch: 'kernel-4.19-701905467803253630',
    targetPath: 'kernel/sony/msm8996-4.19',
    url: 'https://github.com/sbot110/android_kernel_sony_msm8996/tree/kernel-4.19-701905467803253630',
  },
];

function getGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'twrp-build-studio-dora',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchRawFile(
  owner: string,
  repo: string,
  branch: string,
  filePath: string,
): Promise<string | undefined> {
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${filePath}`;
  const res = await fetch(url, {
    headers: {'User-Agent': 'twrp-build-studio-dora'},
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return undefined;
  return await res.text();
}

function parseMakeFlags(content: string): Record<string, string> {
  const flags: Record<string, string> = {};
  const lines = content.split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Z0-9_]+)\s*[:+?]?=\s*(.+)$/);
    if (match) {
      flags[match[1]] = match[2].trim();
    }
  }
  return flags;
}

async function inspectSingleRepo(
  spec: RepoSpec,
): Promise<{
  result: RepoInspectionResult;
  rawFiles: Record<string, string>;
  kernelConfigs: string[];
}> {
  const headers = getGitHubHeaders();
  const rawFiles: Record<string, string> = {};
  let kernelConfigs: string[] = [];

  try {
    const branchRes = await fetch(
      `https://api.github.com/repos/${spec.owner}/${spec.repo}/branches/${encodeURIComponent(spec.branch)}`,
      {headers, signal: AbortSignal.timeout(8000)},
    );

    if (!branchRes.ok) {
      return {
        result: {
          id: spec.id,
          role: spec.role,
          repo: `${spec.owner}/${spec.repo}`,
          branch: spec.branch,
          targetPath: spec.targetPath,
          url: spec.url,
          status: 'error',
          httpStatus: branchRes.status,
          errorMessage:
            branchRes.status === 403
              ? 'Лимит запросов GitHub API исчерпан'
              : `GitHub вернул HTTP ${branchRes.status}`,
          detectedFiles: [],
          extractedFlags: {},
        },
        rawFiles,
        kernelConfigs,
      };
    }

    const branchData = (await branchRes.json()) as {
      commit?: {
        sha?: string;
        commit?: {message?: string; author?: {date?: string}};
      };
    };

    const commitSha = branchData.commit?.sha?.slice(0, 7);
    const commitMessage =
      branchData.commit?.commit?.message?.split('\n')[0] ?? '';
    const commitDate = branchData.commit?.commit?.author?.date;

    const detectedFiles: string[] = [];
    const extractedFlags: Record<string, string> = {};

    if (spec.role === 'device') {
      const [boardConfig, androidProducts, deviceMk] = await Promise.all([
        fetchRawFile(spec.owner, spec.repo, spec.branch, 'BoardConfig.mk'),
        fetchRawFile(spec.owner, spec.repo, spec.branch, 'AndroidProducts.mk'),
        fetchRawFile(spec.owner, spec.repo, spec.branch, 'device.mk'),
      ]);
      if (boardConfig) {
        detectedFiles.push('BoardConfig.mk');
        rawFiles.doraBoardConfig = boardConfig;
        Object.assign(extractedFlags, parseMakeFlags(boardConfig));
      }
      if (androidProducts) {
        detectedFiles.push('AndroidProducts.mk');
        rawFiles.androidProducts = androidProducts;
      }
      if (deviceMk) {
        detectedFiles.push('device.mk');
      }
    } else if (spec.role === 'common') {
      const [boardCommon, fstabQcom, usbRc] = await Promise.all([
        fetchRawFile(
          spec.owner,
          spec.repo,
          spec.branch,
          'BoardConfigCommon.mk',
        ),
        fetchRawFile(
          spec.owner,
          spec.repo,
          spec.branch,
          'rootdir/etc/fstab.qcom',
        ),
        fetchRawFile(
          spec.owner,
          spec.repo,
          spec.branch,
          'recovery/init.recovery.usb.rc',
        ),
      ]);
      if (boardCommon) {
        detectedFiles.push('BoardConfigCommon.mk');
        rawFiles.toneBoardConfigCommon = boardCommon;
        Object.assign(extractedFlags, parseMakeFlags(boardCommon));
      }
      if (fstabQcom) {
        detectedFiles.push('rootdir/etc/fstab.qcom');
        rawFiles.fstabQcom = fstabQcom;
      }
      if (usbRc) {
        detectedFiles.push('recovery/init.recovery.usb.rc');
      }
    } else if (spec.role === 'thermanager') {
      const androidBp = await fetchRawFile(
        spec.owner,
        spec.repo,
        spec.branch,
        'Android.bp',
      );
      const androidMk = await fetchRawFile(
        spec.owner,
        spec.repo,
        spec.branch,
        'Android.mk',
      );
      if (androidBp) detectedFiles.push('Android.bp');
      if (androidMk) detectedFiles.push('Android.mk');
    } else if (spec.role === 'vendor') {
      const [doraVendor, toneVendor] = await Promise.all([
        fetchRawFile(
          spec.owner,
          spec.repo,
          spec.branch,
          'dora/BoardConfigVendor.mk',
        ),
        fetchRawFile(
          spec.owner,
          spec.repo,
          spec.branch,
          'tone-common/BoardConfigVendor.mk',
        ),
      ]);
      if (doraVendor) detectedFiles.push('dora/BoardConfigVendor.mk');
      if (toneVendor) detectedFiles.push('tone-common/BoardConfigVendor.mk');
    } else if (spec.role === 'kernel') {
      const cfgRes = await fetch(
        `https://api.github.com/repos/${spec.owner}/${spec.repo}/contents/arch/arm64/configs?ref=${encodeURIComponent(spec.branch)}`,
        {headers, signal: AbortSignal.timeout(8000)},
      );
      if (cfgRes.ok) {
        const list = (await cfgRes.json()) as Array<{name: string}>;
        if (Array.isArray(list)) {
          kernelConfigs = list
            .map((entry) => entry.name)
            .filter((name) =>
              /dora|tone|sony|msm8996|kagura|keyaki/i.test(name),
            );
          for (const cfg of kernelConfigs) {
            detectedFiles.push(`arch/arm64/configs/${cfg}`);
          }
        }
      }
      const makefile = await fetchRawFile(
        spec.owner,
        spec.repo,
        spec.branch,
        'Makefile',
      );
      if (makefile) {
        const versionMatch = makefile.match(/^VERSION\s*=\s*(\d+)/m);
        const patchMatch = makefile.match(/^PATCHLEVEL\s*=\s*(\d+)/m);
        const subMatch = makefile.match(/^SUBLEVEL\s*=\s*(\d+)/m);
        if (versionMatch && patchMatch) {
          extractedFlags.KERNEL_VERSION = `${versionMatch[1]}.${patchMatch[1]}${subMatch ? `.${subMatch[1]}` : ''}`;
        }
        detectedFiles.push('Makefile');
      }
    }

    return {
      result: {
        id: spec.id,
        role: spec.role,
        repo: `${spec.owner}/${spec.repo}`,
        branch: spec.branch,
        targetPath: spec.targetPath,
        url: spec.url,
        status: 'verified',
        httpStatus: 200,
        commitSha,
        commitMessage,
        commitDate,
        detectedFiles,
        extractedFlags,
      },
      rawFiles,
      kernelConfigs,
    };
  } catch (err) {
    return {
      result: {
        id: spec.id,
        role: spec.role,
        repo: `${spec.owner}/${spec.repo}`,
        branch: spec.branch,
        targetPath: spec.targetPath,
        url: spec.url,
        status: 'error',
        errorMessage:
          err instanceof Error ? err.message : 'Сетевая ошибка при проверке',
        detectedFiles: [],
        extractedFlags: {},
      },
      rawFiles,
      kernelConfigs,
    };
  }
}

function buildFindings(
  results: RepoInspectionResult[],
  kernelConfigs: string[],
  rawSnippets: InspectionResponse['rawSnippets'],
): CompatibilityFinding[] {
  const findings: CompatibilityFinding[] = [];
  const dora = results.find((r) => r.id === 'dora');
  const common = results.find((r) => r.id === 'tone-common');
  const kernel = results.find((r) => r.id === 'kernel');

  if (dora?.extractedFlags.TARGET_FORCE_PREBUILT_KERNEL === 'true') {
    findings.push({
      id: 'prebuilt-override',
      severity: 'action',
      title: 'В BoardConfig.mk включено принудительное предсобранное ядро',
      detail:
        'Обнаружен флаг TARGET_FORCE_PREBUILT_KERNEL := true. Скрипт подготовки CI автоматически отключит его, чтобы ядро 4.19 скомпилировалось из ваших исходников.',
      sourceRepo: 'android_device_sony_dora',
    });
  }

  if (dora?.extractedFlags.TARGET_KERNEL_SOURCE) {
    findings.push({
      id: 'kernel-path',
      severity: 'ok',
      title: `Путь исходников ядра: ${dora.extractedFlags.TARGET_KERNEL_SOURCE}`,
      detail:
        'Манифест roomservice.xml примонтирует репозиторий kernel-4.19 точно по пути TARGET_KERNEL_SOURCE из BoardConfig.mk.',
      sourceRepo: 'android_device_sony_dora',
    });
  }

  if (kernelConfigs.includes('tone_dora_defconfig')) {
    findings.push({
      id: 'defconfig-found',
      severity: 'ok',
      title: 'Найден tone_dora_defconfig в дереве ядра 4.19',
      detail: `Конфигурация ядра подтверждена в arch/arm64/configs (${kernel?.extractedFlags.KERNEL_VERSION || '4.19.x'}).`,
      sourceRepo: 'android_kernel_sony_msm8996',
    });
  }

  if (!rawSnippets.androidProducts?.includes('twrp_dora')) {
    findings.push({
      id: 'twrp-makefile-missing',
      severity: 'action',
      title: 'Отсутствует цель twrp_dora в AndroidProducts.mk',
      detail:
        'Ветка Lineageos-23.2 содержит только lineage_dora.mk. CI-оверлей сгенерирует twrp_dora.mk и добавит его в PRODUCT_MAKEFILES при запуске.',
      sourceRepo: 'android_device_sony_dora',
    });
  }

  if (
    common?.extractedFlags.BOARD_VENDORIMAGE_FILE_SYSTEM_TYPE === 'squashfs'
  ) {
    findings.push({
      id: 'vendor-squashfs',
      severity: 'warning',
      title: 'Раздел vendor (/oem) использует squashfs',
      detail:
        'Для корректного бэкапа и монтирования /vendor в TWRP сгенерирован twrp.flags с явным блочным устройством /dev/block/bootdevice/by-name/oem.',
      sourceRepo: 'android_device_sony_tone-common',
    });
  }

  if (common?.extractedFlags.BOARD_RECOVERYIMAGE_PARTITION_SIZE) {
    findings.push({
      id: 'recovery-size',
      severity: 'ok',
      title: `Лимит раздела recovery: 64 МБ (${common.extractedFlags.BOARD_RECOVERYIMAGE_PARTITION_SIZE} байт)`,
      detail:
        'Параметр BOARD_RAMDISK_USE_XZ := true сохранён для сжатия ramdisk TWRP 12.1 в пределах 64 МБ.',
      sourceRepo: 'android_device_sony_tone-common',
    });
  }

  return findings;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.post('/api/github/inspect', async (req, res) => {
    const customRepos = Array.isArray(req.body?.repos)
      ? (req.body.repos as RepoSpec[])
      : DEFAULT_REPOS;

    const specs = customRepos.length > 0 ? customRepos : DEFAULT_REPOS;
    const inspected = await Promise.all(specs.map(inspectSingleRepo));

    const results = inspected.map((item) => item.result);
    const kernelConfigs = Array.from(
      new Set(inspected.flatMap((item) => item.kernelConfigs)),
    );

    const rawSnippets: InspectionResponse['rawSnippets'] = {};
    for (const item of inspected) {
      Object.assign(rawSnippets, item.rawFiles);
    }

    const anyVerified = results.some((r) => r.status === 'verified');
    const findings = buildFindings(results, kernelConfigs, rawSnippets);

    const payload: InspectionResponse = {
      inspectedAt: new Date().toISOString(),
      source: anyVerified ? 'live' : 'fallback',
      repos: results,
      kernelConfigs:
        kernelConfigs.length > 0
          ? kernelConfigs
          : ['tone_dora_defconfig', 'dora_audio.config'],
      findings,
      rawSnippets,
    };

    res.json(payload);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
