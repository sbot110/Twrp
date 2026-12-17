/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {CiWorkflowPanel} from './components/CiWorkflowPanel';
import {FilePreviewPanel} from './components/FilePreviewPanel';
import {KernelConfigPanel} from './components/KernelConfigPanel';
import {ReposPanel} from './components/ReposPanel';
import {Sidebar} from './components/Sidebar';
import {TopBar, type WorkspaceSection} from './components/TopBar';
import {TwrpConfigPanel} from './components/TwrpConfigPanel';
import {DEFAULT_BUILD_CONFIG, DEFAULT_REPOS} from './lib/defaults';
import {generateAllFiles} from './lib/generators';
import type {
  BuildConfigState,
  CompatibilityFinding,
  InspectionResponse,
  RepoInspectionResult,
  RepoSpec,
} from './types/twrp';

const STORAGE_CONFIG_KEY = 'twrp_studio_dora_config_v1';
const STORAGE_REPOS_KEY = 'twrp_studio_dora_repos_v1';
const STORAGE_THEME_KEY = 'twrp_studio_dora_theme_v1';

function loadStoredConfig(): BuildConfigState {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_BUILD_CONFIG;
    return {...DEFAULT_BUILD_CONFIG, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_BUILD_CONFIG;
  }
}

function loadStoredRepos(): RepoSpec[] {
  try {
    const raw = localStorage.getItem(STORAGE_REPOS_KEY);
    if (!raw) return DEFAULT_REPOS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length === DEFAULT_REPOS.length
      ? parsed
      : DEFAULT_REPOS;
  } catch {
    return DEFAULT_REPOS;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('repos');
  const [repos, setRepos] = useState<RepoSpec[]>(loadStoredRepos);
  const [config, setConfig] = useState<BuildConfigState>(loadStoredConfig);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [inspectionResults, setInspectionResults] = useState<
    RepoInspectionResult[]
  >([]);
  const [findings, setFindings] = useState<CompatibilityFinding[]>([]);
  const [detectedKernelConfigs, setDetectedKernelConfigs] = useState<string[]>([
    'tone_dora_defconfig',
    'dora_audio.config',
  ]);
  const [inspectedAt, setInspectedAt] = useState<string | null>(null);
  const [inspectionSource, setInspectionSource] = useState<
    'live' | 'fallback' | null
  >(null);
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    '.github/workflows/build-twrp.yml',
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPOS_KEY, JSON.stringify(repos));
    } catch {
      // Ignore storage quota errors
    }
  }, [repos]);

  const runInspection = useCallback(async (reposToInspect: RepoSpec[]) => {
    setIsInspecting(true);
    setInspectError(null);
    try {
      const response = await fetch('/api/github/inspect', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({repos: reposToInspect}),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as InspectionResponse;
      setInspectionResults(data.repos);
      setFindings(data.findings);
      if (data.kernelConfigs.length > 0) {
        setDetectedKernelConfigs(data.kernelConfigs);
      }
      setInspectedAt(data.inspectedAt);
      setInspectionSource(data.source);
    } catch (err) {
      setInspectError(
        err instanceof Error
          ? err.message
          : 'Не удалось связаться с сервером проверки репозиториев',
      );
    } finally {
      setIsInspecting(false);
    }
  }, []);

  useEffect(() => {
    runInspection(repos);
    // Run initial inspection once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generatedFiles = useMemo(
    () => generateAllFiles(repos, config),
    [repos, config],
  );

  const handleUpdateConfig = useCallback(
    <K extends keyof BuildConfigState>(key: K, value: BuildConfigState[K]) => {
      setConfig((prev) => ({...prev, [key]: value}));
    },
    [],
  );

  const handleUpdateRepoBranch = useCallback((id: string, branch: string) => {
    setRepos((prev) =>
      prev.map((repo) =>
        repo.id === id
          ? {
              ...repo,
              branch,
              url: `https://github.com/${repo.owner}/${repo.repo}/tree/${encodeURIComponent(branch)}`,
            }
          : repo,
      ),
    );
  }, []);

  const handleResetDefaults = useCallback(() => {
    setRepos(DEFAULT_REPOS);
    setConfig(DEFAULT_BUILD_CONFIG);
    runInspection(DEFAULT_REPOS);
  }, [runInspection]);

  const handleDownloadZip = useCallback(async () => {
    setIsExporting(true);
    try {
      const zip = new JSZip();
      for (const file of generatedFiles) {
        zip.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({type: 'blob'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `twrp-${config.twrpBranch}-${config.deviceCodename}-ci.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  }, [generatedFiles, config.twrpBranch, config.deviceCodename]);

  const verifiedCount = inspectionResults.filter(
    (r) => r.status === 'verified',
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onDownloadZip={handleDownloadZip}
        isExporting={isExporting}
      />

      <div className="flex-1 w-full max-w-[1440px] mx-auto flex flex-col lg:flex-row">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          config={config}
          verifiedCount={verifiedCount}
          totalRepos={repos.length}
          findingsCount={findings.length}
          filesCount={generatedFiles.length}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onResetDefaults={handleResetDefaults}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {activeSection === 'repos' && (
            <ReposPanel
              repos={repos}
              inspectionResults={inspectionResults}
              findings={findings}
              inspectedAt={inspectedAt}
              inspectionSource={inspectionSource}
              isInspecting={isInspecting}
              inspectError={inspectError}
              onInspect={() => runInspection(repos)}
              onUpdateRepoBranch={handleUpdateRepoBranch}
              onGoToFiles={() => setActiveSection('files')}
            />
          )}

          {activeSection === 'twrp' && (
            <TwrpConfigPanel config={config} onChange={handleUpdateConfig} />
          )}

          {activeSection === 'kernel' && (
            <KernelConfigPanel
              config={config}
              detectedKernelConfigs={detectedKernelConfigs}
              onChange={handleUpdateConfig}
            />
          )}

          {activeSection === 'ci' && (
            <CiWorkflowPanel
              config={config}
              onChange={handleUpdateConfig}
              onOpenWorkflowFile={() => {
                setSelectedFilePath('.github/workflows/build-twrp.yml');
                setActiveSection('files');
              }}
            />
          )}

          {activeSection === 'files' && (
            <FilePreviewPanel
              files={generatedFiles}
              selectedPath={selectedFilePath}
              onSelectPath={setSelectedFilePath}
              onDownloadZip={handleDownloadZip}
            />
          )}
        </main>
      </div>
    </div>
  );
}
