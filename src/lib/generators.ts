import type {BuildConfigState, GeneratedFile, RepoSpec} from '../types/twrp';

export function generateRoomserviceXml(
  repos: RepoSpec[],
  config: BuildConfigState,
): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<manifest>',
    '  <remote name="sbot-gh" fetch="https://github.com/" />',
    '',
  ];

  for (const repo of repos) {
    const targetPath =
      repo.role === 'kernel' ? config.kernelSourcePath : repo.targetPath;
    lines.push(
      `  <project name="${repo.owner}/${repo.repo}" path="${targetPath}" remote="sbot-gh" revision="${repo.branch}" clone-depth="1" />`,
    );
  }

  lines.push('</manifest>', '');
  return lines.join('\n');
}

export function generateTwrpDeviceMk(config: BuildConfigState): string {
  return `# Copyright (C) 2026 Sony Tone TWRP Build Configuration
# Target: Sony ${config.deviceModel} (${config.deviceCodename})

$(call inherit-product, $(SRC_TARGET_DIR)/product/core_64_bit.mk)
$(call inherit-product, $(SRC_TARGET_DIR)/product/base.mk)

# Inherit device configuration
$(call inherit-product, device/sony/${config.deviceCodename}/device.mk)

# Inherit common TWRP configuration (${config.twrpBranch})
$(call inherit-product, vendor/twrp/config/common.mk)

# Device identifiers
PRODUCT_NAME := twrp_${config.deviceCodename}
PRODUCT_DEVICE := ${config.deviceCodename}
PRODUCT_BRAND := Sony
PRODUCT_MODEL := ${config.deviceModel}
PRODUCT_MANUFACTURER := Sony
TARGET_VENDOR := sony
`;
}

export function generateBoardConfigTwrp(config: BuildConfigState): string {
  const lines: string[] = [
    `# TWRP 12.1 Overlay for Sony ${config.deviceModel} (${config.deviceCodename})`,
    `# Generated for minimal-manifest-twrp (${config.twrpBranch})`,
    '',
    '# Recovery partition & ramdisk',
    `BOARD_RECOVERYIMAGE_PARTITION_SIZE := ${config.recoveryPartitionSize}`,
    'BOARD_RAMDISK_USE_XZ := true',
    `TARGET_RECOVERY_PIXEL_FORMAT := ${config.pixelFormat}`,
    `TW_THEME := ${config.twTheme}`,
    'RECOVERY_SDCARD_ON_DATA := true',
    'BOARD_HAS_NO_REAL_SDCARD := false',
    '',
    '# Kernel 4.19 build configuration',
    `BOARD_KERNEL_IMAGE_NAME := ${config.kernelImageName}`,
    `TARGET_KERNEL_CONFIG := ${config.kernelConfig}`,
    `TARGET_KERNEL_SOURCE := ${config.kernelSourcePath}`,
  ];

  if (config.kernelBuildMode === 'inline-source') {
    lines.push(
      'TARGET_FORCE_PREBUILT_KERNEL := false',
      'TARGET_PREBUILT_KERNEL :=',
      'TARGET_KERNEL_ARCH := arm64',
      'TARGET_KERNEL_HEADER_ARCH := arm64',
    );
    if (config.kernelCompiler === 'clang-r416183b') {
      lines.push(
        'TARGET_KERNEL_CLANG_COMPILE := true',
        'TARGET_KERNEL_CLANG_VERSION := r416183b',
        'TARGET_KERNEL_LLVM_BINUTILS := false',
      );
    } else if (config.kernelCompiler === 'clang-proton') {
      lines.push(
        'TARGET_KERNEL_CLANG_COMPILE := true',
        'TARGET_KERNEL_CLANG_PATH := $(BUILD_TOP)/prebuilts/clang/host/linux-x86/clang-proton',
        'TARGET_KERNEL_LLVM_BINUTILS := true',
      );
    } else {
      lines.push(
        'TARGET_KERNEL_CLANG_COMPILE := false',
        'TARGET_KERNEL_LLVM_BINUTILS := false',
      );
    }
  } else {
    lines.push(
      'TARGET_FORCE_PREBUILT_KERNEL := true',
      `TARGET_PREBUILT_KERNEL := device/sony/${config.deviceCodename}/prebuilt/kernel419/${config.kernelImageName}`,
    );
  }

  lines.push(
    '',
    '# Display & Hardware controls',
    `TW_BRIGHTNESS_PATH := "${config.brightnessPath}"`,
    `TW_MAX_BRIGHTNESS := ${config.maxBrightness}`,
    `TW_DEFAULT_BRIGHTNESS := ${config.defaultBrightness}`,
    'TW_INPUT_BLACKLIST := "hbtp_vm"',
    'TW_USE_TOOLBOX := true',
  );

  if (config.qcomRtcFix) {
    lines.push('TARGET_RECOVERY_QCOM_RTC_FIX := true');
  }
  if (config.includeNtfs3g) {
    lines.push('TW_INCLUDE_NTFS_3G := true');
  }
  if (config.extraLanguages) {
    lines.push('TW_EXTRA_LANGUAGES := true');
  }
  if (config.excludeApex) {
    lines.push('TW_EXCLUDE_APEX := true');
  }
  if (config.includeCrypto) {
    lines.push(
      '',
      '# Encryption / FBE & Keymaster support',
      'TW_INCLUDE_CRYPTO := true',
      'TW_INCLUDE_CRYPTO_FBE := true',
      'TW_INCLUDE_FBE_METADATA_DECRYPT := true',
      'BOARD_USES_QCOM_FBE_DECRYPTION := true',
    );
    if (config.includeKeymaster) {
      lines.push('TW_USE_FSCRYPT_POLICY := 1');
    }
  }

  if (config.useRecoveryFstabFlags) {
    lines.push(
      '',
      '# TWRP fstab override',
      `TARGET_RECOVERY_FSTAB := device/sony/${config.deviceCodename}/recovery/root/system/etc/twrp.flags`,
    );
  }

  if (config.allowMissingDependencies) {
    lines.push('', 'ALLOW_MISSING_DEPENDENCIES := true');
  }

  lines.push('');
  return lines.join('\n');
}

export function generateTwrpFlags(config: BuildConfigState): string {
  return `# TWRP partition flags for Sony ${config.deviceModel} (${config.deviceCodename})
# Derived from tone-common/rootdir/etc/fstab.qcom (msm8996 A-only layout)

# mount_point   fstype   device                                            flags
/boot           emmc     /dev/block/bootdevice/by-name/boot
/recovery       emmc     /dev/block/bootdevice/by-name/recovery            flags=backup=1
/cache          ext4     /dev/block/bootdevice/by-name/cache               flags=wipeingui
/system_root    ext4     /dev/block/bootdevice/by-name/system              flags=display="System";backup=0;wipeingui
/system_image   emmc     /dev/block/bootdevice/by-name/system              flags=display="System Image";backup=1;flashimg=1
/vendor         squashfs /dev/block/bootdevice/by-name/oem                 flags=display="Vendor (OEM)";backup=0
/vendor_image   emmc     /dev/block/bootdevice/by-name/oem                 flags=display="Vendor Image";backup=1;flashimg=1
/data           f2fs     /dev/block/bootdevice/by-name/userdata            flags=fileencryption=ice:aes-256-cts;encryptable=footer;length=-16384
/persist        ext4     /dev/block/bootdevice/by-name/persist             flags=display="Persist";backup=1
/firmware       vfat     /dev/block/bootdevice/by-name/modem               flags=display="Firmware";mounttodecrypt;fsflags=ro
/bt_firmware    vfat     /dev/block/bootdevice/by-name/bluetooth           flags=display="Bluetooth";fsflags=ro
/dsp            ext4     /dev/block/bootdevice/by-name/dsp                 flags=display="DSP";fsflags=ro
/misc           emmc     /dev/block/bootdevice/by-name/misc

# Removable storage
/external_sd    auto     /dev/block/mmcblk1p1   /dev/block/mmcblk1         flags=display="MicroSD";storage;wipeingui;removable
/usb_otg        auto     /dev/block/sda1        /dev/block/sda             flags=display="USB-OTG";storage;wipeingui;removable
`;
}

export function generatePrepareScript(config: BuildConfigState): string {
  const codename = config.deviceCodename;
  const deviceDir = `device/sony/${codename}`;

  return `#!/usr/bin/env bash
set -euo pipefail

WORKSPACE_DIR="\${1:-$(pwd)}"
SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "\${SCRIPT_DIR}/.." && pwd)"
DEVICE_DIR="\${WORKSPACE_DIR}/${deviceDir}"
BOARD_CFG="\${DEVICE_DIR}/BoardConfig.mk"
ANDROID_PRODUCTS="\${DEVICE_DIR}/AndroidProducts.mk"

echo ">>> Applying TWRP ${config.twrpBranch} overlay to \${DEVICE_DIR}"

# 1. Copy twrp_${codename}.mk & BoardConfigTwrp.mk
cp "\${ROOT_DIR}/overlay/twrp_${codename}.mk" "\${DEVICE_DIR}/twrp_${codename}.mk"
cp "\${ROOT_DIR}/overlay/BoardConfigTwrp.mk" "\${DEVICE_DIR}/BoardConfigTwrp.mk"

# 2. Install twrp.flags into recovery rootfs
mkdir -p "\${DEVICE_DIR}/recovery/root/system/etc"
cp "\${ROOT_DIR}/overlay/twrp.flags" "\${DEVICE_DIR}/recovery/root/system/etc/twrp.flags"

# 3. Register twrp_${codename}.mk in AndroidProducts.mk
if ! grep -q "twrp_${codename}.mk" "\${ANDROID_PRODUCTS}"; then
  cat << 'EOF' >> "\${ANDROID_PRODUCTS}"

PRODUCT_MAKEFILES += \\
    \$(LOCAL_DIR)/twrp_${codename}.mk

COMMON_LUNCH_CHOICES += \\
    twrp_${codename}-eng \\
    twrp_${codename}-userdebug
EOF
fi

# 4. Patch BoardConfig.mk for ${config.kernelBuildMode === 'inline-source' ? 'inline kernel 4.19 compilation' : 'prebuilt kernel'}
${
  config.kernelBuildMode === 'inline-source'
    ? `sed -i 's/^TARGET_FORCE_PREBUILT_KERNEL := true/# TARGET_FORCE_PREBUILT_KERNEL := true (disabled for inline kernel 4.19 build)/g' "\${BOARD_CFG}"
sed -i 's/^TARGET_PREBUILT_KERNEL :=/# TARGET_PREBUILT_KERNEL :=/g' "\${BOARD_CFG}"`
    : 'echo ">>> Keeping prebuilt kernel flags in BoardConfig.mk"'
}

if ! grep -q "BoardConfigTwrp.mk" "\${BOARD_CFG}"; then
  echo "" >> "\${BOARD_CFG}"
  echo "-include ${deviceDir}/BoardConfigTwrp.mk" >> "\${BOARD_CFG}"
fi

# 5. Compatibility guard: tone-common references vendor/lineage/config in some LineageOS 23.2 paths
TONE_COMMON="\${WORKSPACE_DIR}/device/sony/tone-common"
if [ -f "\${TONE_COMMON}/BoardConfigCommon.mk" ]; then
  sed -i 's|^include device/qcom/sepolicy-legacy-um/SEPolicy.mk|-include device/qcom/sepolicy-legacy-um/SEPolicy.mk|g' "\${TONE_COMMON}/BoardConfigCommon.mk"
fi

${
  config.includeThermanager
    ? `# 6. Ensure hardware/sony/thermanager builds cleanly inside minimal TWRP tree
echo ">>> thermanager present at \${WORKSPACE_DIR}/hardware/sony/thermanager"`
    : `# 6. Skip thermanager if excluded
rm -rf "\${WORKSPACE_DIR}/hardware/sony/thermanager"`
}

echo ">>> TWRP overlay applied successfully."
`;
}

export function generateGithubWorkflow(
  repos: RepoSpec[],
  config: BuildConfigState,
): string {
  const codename = config.deviceCodename;
  const repoCloneLines = repos
    .map((r) => {
      const targetPath =
        r.role === 'kernel' ? config.kernelSourcePath : r.targetPath;
      return `          git clone --depth=1 -b "${r.branch}" "https://github.com/${r.owner}/${r.repo}.git" "${targetPath}"`;
    })
    .join('\n');

  return `name: Build TWRP (${config.twrpBranch}) for ${codename}

on:
  workflow_dispatch:
    inputs:
      lunch_target:
        description: "Lunch target"
        required: true
        default: "${config.lunchTarget}"
      kernel_config:
        description: "Kernel 4.19 defconfig"
        required: true
        default: "${config.kernelConfig}"

permissions:
  contents: write

jobs:
  build-twrp:
    runs-on: ubuntu-22.04
    timeout-minutes: 180

    steps:
      - name: Checkout CI configuration repository
        uses: actions/checkout@v4
        with:
          path: ci-config

${
  config.runnerCleanup
    ? `      - name: Maximize runner disk space
        run: |
          df -h
          sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc /opt/hostedtoolcache/CodeQL /usr/local/share/boost /usr/local/share/chromium
          sudo docker image prune --all --force || true
          sudo swapoff -a || true
          sudo rm -f /mnt/swapfile || true
          sudo apt-get clean
          df -h
`
    : ''
}      - name: Install Android & TWRP build dependencies
        run: |
          sudo apt-get update
          sudo apt-get install -y \\
            bc bison build-essential ccache curl flex g++-multilib gcc-multilib \\
            git git-lfs gnupg gperf imagemagick lib32ncurses5-dev lib32readline-dev \\
            lib32z1-dev liblz4-tool libncurses5 libncurses5-dev libsdl1.2-dev \\
            libssl-dev libxml2 libxml2-utils lzop pngcrush rsync schedtool \\
            squashfs-tools xsltproc zip zlib1g-dev python-is-python3 python3-mako

      - name: Install repo tool
        run: |
          mkdir -p ~/.bin
          curl -fsSL https://storage.googleapis.com/git-repo-downloads/repo -o ~/.bin/repo
          chmod a+x ~/.bin/repo
          echo "$HOME/.bin" >> $GITHUB_PATH

      - name: Configure Git identity
        run: |
          git config --global user.name "TWRP Builder"
          git config --global user.email "builder@users.noreply.github.com"
          git config --global color.ui false

${
  config.useCcache
    ? `      - name: Restore ccache
        uses: actions/cache@v4
        with:
          path: ~/.ccache
          key: twrp-${codename}-${config.twrpBranch}-\${{ github.run_id }}
          restore-keys: |
            twrp-${codename}-${config.twrpBranch}-
`
    : ''
}      - name: Initialize & sync minimal-manifest-twrp (${config.twrpBranch})
        run: |
          mkdir -p ~/twrp
          cd ~/twrp
          repo init --depth=1 -u ${config.manifestUrl} -b ${config.twrpBranch}
          repo sync -c --no-clone-bundle --no-tags --optimized-fetch --prune -j$(nproc --all)

      - name: Clone Sony ${codename} & Kernel 4.19 source trees
        run: |
          cd ~/twrp
          mkdir -p .repo/local_manifests device/sony hardware/sony vendor kernel/sony
          cp "$GITHUB_WORKSPACE/ci-config/local_manifests/roomservice.xml" .repo/local_manifests/roomservice.xml
${repoCloneLines}

      - name: Apply TWRP overlay & inline Kernel 4.19 patches
        run: |
          chmod +x "$GITHUB_WORKSPACE/ci-config/scripts/prepare_twrp_tree.sh"
          bash "$GITHUB_WORKSPACE/ci-config/scripts/prepare_twrp_tree.sh" ~/twrp

      - name: Compile TWRP (${config.lunchTarget}) with Kernel 4.19
        env:
          ALLOW_MISSING_DEPENDENCIES: "${config.allowMissingDependencies ? 'true' : 'false'}"
          USE_CCACHE: "${config.useCcache ? '1' : '0'}"
          CCACHE_EXEC: /usr/bin/ccache
          TARGET_KERNEL_CONFIG: \${{ github.event.inputs.kernel_config || '${config.kernelConfig}' }}
        run: |
          cd ~/twrp
          ${config.useCcache ? 'ccache -M 10G' : ''}
          set +u
          source build/envsetup.sh
          lunch "\${{ github.event.inputs.lunch_target || '${config.lunchTarget}' }}"
          set -u
          if command -v mka >/dev/null 2>&1; then
            mka recoveryimage -j$(nproc --all)
          else
            m recoveryimage -j$(nproc --all)
          fi

      - name: Package recovery image
        id: package
        run: |
          OUT_DIR=~/twrp/out/target/product/${codename}
          mkdir -p "$GITHUB_WORKSPACE/output"
          cp "$OUT_DIR/recovery.img" "$GITHUB_WORKSPACE/output/twrp-${config.twrpBranch}-${codename}-k419.img"
          sha256sum "$GITHUB_WORKSPACE/output/twrp-${config.twrpBranch}-${codename}-k419.img" > "$GITHUB_WORKSPACE/output/recovery.sha256"
          ls -lh "$GITHUB_WORKSPACE/output"

      - name: Upload recovery.img artifact
        uses: actions/upload-artifact@v4
        with:
          name: twrp-${config.twrpBranch}-${codename}
          path: output/*
          retention-days: ${config.artifactRetentionDays}
${
  config.createGithubRelease
    ? `
      - name: Publish GitHub Release
        if: success()
        uses: softprops/action-gh-release@v2
        with:
          tag_name: twrp-${codename}-\${{ github.run_number }}
          name: TWRP ${config.twrpBranch} for Sony ${config.deviceModel} (${codename})
          files: output/*
          generate_release_notes: true
`
    : ''
}`;
}

export function generateReadme(
  repos: RepoSpec[],
  config: BuildConfigState,
): string {
  return `# TWRP ${config.twrpBranch} Build Kit — Sony ${config.deviceModel} (${config.deviceCodename})

Автоматизированный набор конфигураций и GitHub Actions CI для сборки **TWRP (${config.twrpBranch})** с компиляцией ядра **Linux 4.19** из ваших исходников.

## Подключенные репозитории

${repos.map((r) => `- \`${r.targetPath}\`: [${r.owner}/${r.repo}](${r.url}) (ветка \`${r.branch}\`)`).join('\n')}

## Как запустить сборку в GitHub Actions

1. Создайте новый репозиторий на GitHub (например, \`twrp_builder_sony_dora\`).
2. Распакуйте содержимое скачанного ZIP-архива в корень нового репозитория и выполните пуш в ветку \`main\`:
   \`\`\`bash
   git init
   git add .
   git commit -m "Add TWRP ${config.twrpBranch} CI build configuration for ${config.deviceCodename}"
   git branch -M main
   git remote add origin https://github.com/<ВАШ_ЛОГИН>/twrp_builder_sony_dora.git
   git push -u origin main
   \`\`\`
3. Откройте вкладку **Actions** на GitHub → выберите **Build TWRP (${config.twrpBranch}) for ${config.deviceCodename}** → нажмите **Run workflow**.
4. По завершении сборки (~45–75 минут) скачайте готовый \`twrp-${config.twrpBranch}-${config.deviceCodename}-k419.img\` из раздела **Artifacts**${config.createGithubRelease ? ' или из **Releases**' : ''}.

## Прошивка на устройство

\`\`\`bash
adb reboot bootloader
fastboot flash recovery twrp-${config.twrpBranch}-${config.deviceCodename}-k419.img
fastboot reboot recovery
\`\`\`
`;
}

export function generateAllFiles(
  repos: RepoSpec[],
  config: BuildConfigState,
): GeneratedFile[] {
  return [
    {
      path: '.github/workflows/build-twrp.yml',
      label: 'build-twrp.yml',
      language: 'yaml',
      description:
        'Полный GitHub Actions пайплайн: очистка раннера, синхронизация twrp-12.1, клонирование 5 веток, сборка ядра 4.19 и публикация recovery.img.',
      content: generateGithubWorkflow(repos, config),
    },
    {
      path: 'local_manifests/roomservice.xml',
      label: 'roomservice.xml',
      language: 'xml',
      description:
        'Манифест локальных репозиториев с точным сопоставлением веток Lineageos-23.2 и kernel-4.19.',
      content: generateRoomserviceXml(repos, config),
    },
    {
      path: 'scripts/prepare_twrp_tree.sh',
      label: 'prepare_twrp_tree.sh',
      language: 'bash',
      description:
        'Скрипт интеграции: добавляет twrp_dora.mk в AndroidProducts.mk и снимает TARGET_FORCE_PREBUILT_KERNEL для компиляции ядра 4.19.',
      content: generatePrepareScript(config),
    },
    {
      path: `overlay/twrp_${config.deviceCodename}.mk`,
      label: `twrp_${config.deviceCodename}.mk`,
      language: 'makefile',
      description:
        'Продуктовый Makefile для lunch twrp_dora-eng на базе vendor/twrp/config/common.mk.',
      content: generateTwrpDeviceMk(config),
    },
    {
      path: 'overlay/BoardConfigTwrp.mk',
      label: 'BoardConfigTwrp.mk',
      language: 'makefile',
      description:
        'Флаги TWRP 12.1: тема portrait_hdpi, RGBX_8888, лимит 64 МБ, параметры ядра 4.19 и FBE.',
      content: generateBoardConfigTwrp(config),
    },
    {
      path: 'overlay/twrp.flags',
      label: 'twrp.flags',
      language: 'fstab',
      description:
        'Карта разделов TWRP, адаптированная из tone-common/fstab.qcom (включая /vendor на /oem squashfs).',
      content: generateTwrpFlags(config),
    },
    {
      path: 'README.md',
      label: 'README.md',
      language: 'markdown',
      description:
        'Пошаговая инструкция по запуску сборки на GitHub и прошивке через fastboot.',
      content: generateReadme(repos, config),
    },
  ];
}
