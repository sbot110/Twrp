export type RepoRole =
  | 'device'
  | 'common'
  | 'thermanager'
  | 'vendor'
  | 'kernel';

export interface RepoSpec {
  id: string;
  role: RepoRole;
  name: string;
  owner: string;
  repo: string;
  branch: string;
  targetPath: string;
  url: string;
}

export interface RepoInspectionResult {
  id: string;
  role: RepoRole;
  repo: string;
  branch: string;
  targetPath: string;
  url: string;
  status: 'idle' | 'loading' | 'verified' | 'error';
  httpStatus?: number;
  errorMessage?: string;
  commitSha?: string;
  commitMessage?: string;
  commitDate?: string;
  detectedFiles: string[];
  extractedFlags: Record<string, string>;
}

export interface CompatibilityFinding {
  id: string;
  severity: 'ok' | 'warning' | 'action';
  title: string;
  detail: string;
  sourceRepo: string;
}

export interface InspectionResponse {
  inspectedAt: string;
  source: 'live' | 'fallback';
  repos: RepoInspectionResult[];
  kernelConfigs: string[];
  findings: CompatibilityFinding[];
  rawSnippets: {
    doraBoardConfig?: string;
    toneBoardConfigCommon?: string;
    androidProducts?: string;
    fstabQcom?: string;
  };
}

export type TWRPBranch = 'twrp-12.1';
export type KernelBuildMode = 'inline-source' | 'prebuilt';
export type KernelCompiler = 'clang-r416183b' | 'clang-proton' | 'gcc-4.9';

export interface BuildConfigState {
  deviceCodename: string;
  deviceModel: string;
  twrpBranch: TWRPBranch;
  manifestUrl: string;
  lunchTarget: 'twrp_dora-eng' | 'twrp_dora-userdebug';
  kernelBuildMode: KernelBuildMode;
  kernelSourcePath: string;
  kernelConfig: string;
  kernelCompiler: KernelCompiler;
  kernelImageName: string;
  twTheme: 'portrait_hdpi' | 'portrait_mdpi';
  pixelFormat: 'RGBX_8888' | 'RGBA_8888' | 'BGRA_8888';
  includeCrypto: boolean;
  includeKeymaster: boolean;
  qcomRtcFix: boolean;
  useRecoveryFstabFlags: boolean;
  includeNtfs3g: boolean;
  extraLanguages: boolean;
  excludeApex: boolean;
  includeThermanager: boolean;
  allowMissingDependencies: boolean;
  brightnessPath: string;
  maxBrightness: number;
  defaultBrightness: number;
  recoveryPartitionSize: number;
  runnerCleanup: boolean;
  useCcache: boolean;
  createGithubRelease: boolean;
  artifactRetentionDays: number;
}

export interface GeneratedFile {
  path: string;
  label: string;
  language: 'yaml' | 'xml' | 'makefile' | 'bash' | 'fstab' | 'markdown' | 'diff';
  description: string;
  content: string;
}
