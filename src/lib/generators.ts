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
# Standalone TWRP ${config.twrpBranch} product makefile (avoids LineageOS 23.2 ROM-only includes)

$(call inherit-product, $(SRC_TARGET_DIR)/product/core_64_bit.mk)
$(call inherit-product, $(SRC_TARGET_DIR)/product/base.mk)

# Inherit common TWRP configuration (${config.twrpBranch})
$(call inherit-product, vendor/twrp/config/common.mk)

# Device identifiers
PRODUCT_NAME := twrp_${config.deviceCodename}
PRODUCT_DEVICE := ${config.deviceCodename}
PRODUCT_BRAND := Sony
PRODUCT_MODEL := ${config.deviceModel}
PRODUCT_MANUFACTURER := Sony
TARGET_VENDOR := sony

# USB configfs & recovery properties (from tone-common)
PRODUCT_PROPERTY_OVERRIDES += \\
    ro.usb.pid_suffix=1df \\
    sys.usb.configfs=1 \\
    sys.usb.controller=6a00000.dwc3
`;
}

export function generateBoardConfigTwrp(config: BuildConfigState): string {
  const lines: string[] = [
    `# TWRP 12.1 BoardConfig for Sony ${config.deviceModel} (${config.deviceCodename})`,
    `# Clean standalone config derived from sbot110 tone-common + dora for minimal-manifest-twrp (${config.twrpBranch})`,
    '',
    'DEVICE_PATH := device/sony/' + config.deviceCodename,
    '',
    '# Architecture (Sony Tone / Snapdragon 820 msm8996)',
    'TARGET_ARCH := arm64',
    'TARGET_ARCH_VARIANT := armv8-a',
    'TARGET_CPU_ABI := arm64-v8a',
    'TARGET_CPU_ABI2 :=',
    'TARGET_CPU_VARIANT := generic',
    'TARGET_CPU_VARIANT_RUNTIME := kryo',
    'TARGET_2ND_ARCH := arm',
    'TARGET_2ND_ARCH_VARIANT := armv8-a',
    'TARGET_2ND_CPU_ABI := armeabi-v7a',
    'TARGET_2ND_CPU_ABI2 := armeabi',
    'TARGET_2ND_CPU_VARIANT := generic',
    'TARGET_2ND_CPU_VARIANT_RUNTIME := kryo',
    '',
    '# Platform & Bootloader',
    'TARGET_BOARD_PLATFORM := msm8996',
    'TARGET_BOOTLOADER_BOARD_NAME := msm8996',
    'TARGET_NO_BOOTLOADER := true',
    'BOARD_USES_QCOM_HARDWARE := true',
    'TARGET_OTA_ASSERT_DEVICE := dora,dora_dsds,F8131,F8132',
    'AB_OTA_UPDATER := false',
    '',
    '# Kernel offsets & cmdline (from tone-common/BoardConfigCommon.mk)',
    'BOARD_KERNEL_BASE := 0x80000000',
    'BOARD_KERNEL_PAGESIZE := 4096',
    'BOARD_KERNEL_TAGS_OFFSET := 0x01E00000',
    'BOARD_RAMDISK_OFFSET := 0x02000000',
    'BOARD_MKBOOTIMG_ARGS += --ramdisk_offset $(BOARD_RAMDISK_OFFSET) --tags_offset $(BOARD_KERNEL_TAGS_OFFSET)',
    'BOARD_KERNEL_CMDLINE := androidboot.hardware=qcom androidboot.serialconsole=0 ehci-hcd.park=3 cma=64M@0-0xffffffff coherent_pool=2M zram.backend=z3fold loop.max_part=8 androidboot.selinux=permissive androidboot.init_fatal_panic=true panic=5 loglevel=4 lpm_levels.sleep_disabled=1 mem_sleep_default=s2idle',
    '',
    '# Partitions (A-only layout from dora/BoardConfig.mk & tone-common)',
    'BOARD_BOOTIMAGE_PARTITION_SIZE := 67108864',
    `BOARD_RECOVERYIMAGE_PARTITION_SIZE := ${config.recoveryPartitionSize}`,
    'BOARD_CACHEIMAGE_PARTITION_SIZE := 268435456',
    'BOARD_SYSTEMIMAGE_PARTITION_SIZE := 7843348480',
    'BOARD_USERDATAIMAGE_PARTITION_SIZE := 22187851776',
    'BOARD_VENDORIMAGE_PARTITION_SIZE := 419430400',
    'BOARD_VENDORIMAGE_FILE_SYSTEM_TYPE := ext4',
    'TARGET_COPY_OUT_VENDOR := vendor',
    'BOARD_FLASH_BLOCK_SIZE := 262144',
    'TARGET_USERIMAGES_USE_EXT4 := true',
    'TARGET_USERIMAGES_USE_F2FS := true',
    '',
    '# Kernel 4.19 build configuration',
    `BOARD_KERNEL_IMAGE_NAME := ${config.kernelImageName}`,
    `TARGET_KERNEL_CONFIG := ${config.kernelConfig}`,
    `TARGET_KERNEL_SOURCE := ${config.kernelSourcePath}`,
    'TARGET_KERNEL_ARCH := arm64',
    'TARGET_KERNEL_HEADER_ARCH := arm64',
  ];

  if (config.kernelBuildMode === 'inline-source') {
    // Note: vendor/twrp/build/tasks/kernel.mk checks `ifneq ($(TARGET_FORCE_PREBUILT_KERNEL),)`,
    // so both TARGET_FORCE_PREBUILT_KERNEL and TARGET_PREBUILT_KERNEL must remain completely unset.
    if (config.kernelCompiler === 'clang-r416183b') {
      lines.push(
        'TARGET_KERNEL_CLANG_COMPILE := true',
        'TARGET_KERNEL_LLVM_BINUTILS := false',
      );
    } else if (config.kernelCompiler === 'clang-proton') {
      lines.push(
        'TARGET_KERNEL_CLANG_COMPILE := true',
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
    '# TWRP UI, Display & Hardware controls',
    `TARGET_RECOVERY_PIXEL_FORMAT := ${config.pixelFormat}`,
    `TW_THEME := ${config.twTheme}`,
    'RECOVERY_SDCARD_ON_DATA := true',
    'BOARD_HAS_NO_REAL_SDCARD := false',
    `TW_BRIGHTNESS_PATH := "${config.brightnessPath}"`,
    `TW_MAX_BRIGHTNESS := ${config.maxBrightness}`,
    `TW_DEFAULT_BRIGHTNESS := ${config.defaultBrightness}`,
    'TW_INPUT_BLACKLIST := "hbtp_vm"',
    'TW_NO_SCREEN_BLANK := true',
    'TW_FBIOPAN := true',
    'TW_EXCLUDE_DEFAULT_USB_INIT := true',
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

  lines.push(
    '',
    '# Recovery fstab (valid Android fstab v2 copied from tone-common + twrp.flags in recovery/root/system/etc/)',
    `TARGET_RECOVERY_FSTAB := device/sony/${config.deviceCodename}/recovery/root/system/etc/recovery.fstab`,
  );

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
SOURCES_DIR="\${2:-\${HOME}/twrp-sources}"
SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "\${SCRIPT_DIR}/.." && pwd)"
DEVICE_DIR="\${WORKSPACE_DIR}/${deviceDir}"

echo ">>> Assembling clean TWRP ${config.twrpBranch} device tree at \${DEVICE_DIR}"
echo ">>> Source repos staged at \${SOURCES_DIR}"

rm -rf "\${DEVICE_DIR}"
mkdir -p "\${DEVICE_DIR}/recovery/root/system/etc"
mkdir -p "\${DEVICE_DIR}/recovery/root/vendor/etc"
mkdir -p "\${DEVICE_DIR}/recovery/root/vendor/usr/idc"
mkdir -p "\${DEVICE_DIR}/recovery/root/vendor/bin"
mkdir -p "\${DEVICE_DIR}/recovery/root/vendor/lib64/hw"

# 1. Install clean standalone TWRP product & board configs
cp "\${ROOT_DIR}/overlay/twrp_${codename}.mk" "\${DEVICE_DIR}/twrp_${codename}.mk"
cp "\${ROOT_DIR}/overlay/BoardConfigTwrp.mk" "\${DEVICE_DIR}/BoardConfig.mk"
cp "\${ROOT_DIR}/overlay/twrp.flags" "\${DEVICE_DIR}/recovery/root/system/etc/twrp.flags"

cat << 'EOF' > "\${DEVICE_DIR}/AndroidProducts.mk"
PRODUCT_MAKEFILES := \\
    \$(LOCAL_DIR)/twrp_${codename}.mk

COMMON_LUNCH_CHOICES := \\
    twrp_${codename}-eng \\
    twrp_${codename}-userdebug
EOF

cat << 'EOF' > "\${DEVICE_DIR}/Android.mk"
LOCAL_PATH := \$(call my-dir)

ifeq (\$(TARGET_DEVICE),${codename})
include \$(call all-subdir-makefiles,\$(LOCAL_PATH))
endif
EOF

# 2. Extract recovery-specific assets from sbot110 Lineageos-23.2 repos
TONE_SRC="\${SOURCES_DIR}/device/sony/tone-common"
DORA_SRC="\${SOURCES_DIR}/device/sony/${codename}"
VENDOR_SRC="\${SOURCES_DIR}/vendor/sony"

if [ -f "\${TONE_SRC}/rootdir/etc/fstab.qcom" ]; then
  cp "\${TONE_SRC}/rootdir/etc/fstab.qcom" "\${DEVICE_DIR}/recovery/root/system/etc/recovery.fstab"
else
  cp "\${ROOT_DIR}/overlay/twrp.flags" "\${DEVICE_DIR}/recovery/root/system/etc/recovery.fstab"
fi

if [ -f "\${TONE_SRC}/recovery/init.recovery.usb.rc" ]; then
  cp "\${TONE_SRC}/recovery/init.recovery.usb.rc" "\${DEVICE_DIR}/recovery/root/init.recovery.qcom.rc"
fi

if [ -f "\${TONE_SRC}/rootdir/etc/ueventd.qcom.rc" ]; then
  cp "\${TONE_SRC}/rootdir/etc/ueventd.qcom.rc" "\${DEVICE_DIR}/recovery/root/ueventd.qcom.rc"
fi

if [ -f "\${DORA_SRC}/rootdir/vendor/etc/thermanager.xml" ]; then
  cp "\${DORA_SRC}/rootdir/vendor/etc/thermanager.xml" "\${DEVICE_DIR}/recovery/root/vendor/etc/thermanager.xml"
fi

if [ -f "\${DORA_SRC}/idc/clearpad.idc" ]; then
  cp "\${DORA_SRC}/idc/clearpad.idc" "\${DEVICE_DIR}/recovery/root/vendor/usr/idc/clearpad.idc"
fi

${
  config.kernelBuildMode === 'prebuilt'
    ? `# Copy prebuilt kernel if prebuilt mode was selected
if [ -f "\${DORA_SRC}/prebuilt/kernel419/${config.kernelImageName}" ]; then
  mkdir -p "\${DEVICE_DIR}/prebuilt/kernel419"
  cp "\${DORA_SRC}/prebuilt/kernel419/${config.kernelImageName}" "\${DEVICE_DIR}/prebuilt/kernel419/${config.kernelImageName}"
fi`
    : `# Apply TWRP recovery kernel 4.19 patches cleanly
KERNEL_DIR="\${WORKSPACE_DIR}/${config.kernelSourcePath}"
if [ -d "\${ROOT_DIR}/patches" ] && [ -d "\${KERNEL_DIR}/.git" ]; then
  for patch_file in "\${ROOT_DIR}"/patches/*.patch; do
    [ -e "\${patch_file}" ] || continue
    if git -C "\${KERNEL_DIR}" apply --reverse --check "\${patch_file}" >/dev/null 2>&1; then
      echo ">>> Kernel patch already applied: $(basename "\${patch_file}")"
    else
      echo ">>> Applying kernel patch: $(basename "\${patch_file}")"
      git -C "\${KERNEL_DIR}" apply --check "\${patch_file}"
      git -C "\${KERNEL_DIR}" apply "\${patch_file}"
    fi
  done
fi

# Verify inline kernel defconfig exists
ls -la "\${KERNEL_DIR}/arch/arm64/configs/${config.kernelConfig}"`
}

# 3. Stage selected recovery crypto/QSEE blobs from vendor/sony without LineageOS 23.2 Android.bp conflicts
VENDOR_TONE="\${VENDOR_SRC}/tone-common/proprietary/vendor"
for bin in qseecomd; do
  if [ -f "\${VENDOR_TONE}/bin/\${bin}" ]; then
    cp "\${VENDOR_TONE}/bin/\${bin}" "\${DEVICE_DIR}/recovery/root/vendor/bin/\${bin}"
  fi
done
for lib in libQSEEComAPI.so libtime_genoff.so; do
  if [ -f "\${VENDOR_TONE}/lib64/\${lib}" ]; then
    cp "\${VENDOR_TONE}/lib64/\${lib}" "\${DEVICE_DIR}/recovery/root/vendor/lib64/\${lib}"
  fi
done
if [ -f "\${VENDOR_TONE}/lib64/hw/gatekeeper.msm8996.so" ]; then
  cp "\${VENDOR_TONE}/lib64/hw/gatekeeper.msm8996.so" "\${DEVICE_DIR}/recovery/root/vendor/lib64/hw/gatekeeper.msm8996.so"
fi

echo ">>> Clean TWRP ${config.twrpBranch} device tree ready:"
find "\${DEVICE_DIR}" -maxdepth 4 -type f | sort
`;
}

export function generateGithubWorkflow(
  repos: RepoSpec[],
  config: BuildConfigState,
): string {
  const codename = config.deviceCodename;
  const kernelRepo = repos.find((r) => r.role === 'kernel');
  const nonKernelRepos = repos.filter((r) => r.role !== 'kernel');

  const stagingCloneLines = nonKernelRepos
    .map(
      (r) =>
        `          git clone --depth=1 -b "${r.branch}" "https://github.com/${r.owner}/${r.repo}.git" "$HOME/twrp-sources/${r.targetPath}"`,
    )
    .join('\n');

  const kernelCloneLine = kernelRepo
    ? `          git clone --depth=1 -b "\${{ github.event.inputs.kernel_branch || '${kernelRepo.branch}' }}" "https://github.com/${kernelRepo.owner}/${kernelRepo.repo}.git" "${config.kernelSourcePath}"`
    : '';

  return `name: Build TWRP (${config.twrpBranch}) for ${codename}

on:
  workflow_dispatch:
    inputs:
      lunch_target:
        description: "Lunch target"
        required: true
        default: "${config.lunchTarget}"
      kernel_branch:
        description: "Kernel branch (kernel-4.19-701905467803253630 with TWRP fbdev recovery patch)"
        required: true
        default: "${kernelRepo?.branch || 'kernel-4.19-701905467803253630'}"
      kernel_config:
        description: "Kernel defconfig"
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
            bc bison build-essential ccache cpio curl flex g++-multilib gcc-multilib \\
            git git-lfs gnupg gperf imagemagick kmod lib32ncurses5-dev lib32readline-dev \\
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
          path: /tmp/ccache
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

      - name: Clone Sony ${codename} sources & Kernel 4.19 tree
        run: |
          cd ~/twrp
          mkdir -p .repo/local_manifests kernel/sony "$HOME/twrp-sources/device/sony" "$HOME/twrp-sources/hardware/sony" "$HOME/twrp-sources/vendor"
          cp "$GITHUB_WORKSPACE/ci-config/local_manifests/roomservice.xml" .repo/local_manifests/roomservice.xml
${kernelCloneLine}
${stagingCloneLines}

      - name: Assemble clean TWRP ${config.twrpBranch} device tree for ${codename}
        run: |
          chmod +x "$GITHUB_WORKSPACE/ci-config/scripts/prepare_twrp_tree.sh"
          bash "$GITHUB_WORKSPACE/ci-config/scripts/prepare_twrp_tree.sh" ~/twrp "$HOME/twrp-sources"

      - name: Compile TWRP (${config.lunchTarget}) with Kernel 4.19
        env:
          ALLOW_MISSING_DEPENDENCIES: "${config.allowMissingDependencies ? 'true' : 'false'}"
${
  config.useCcache
    ? `          USE_CCACHE: "1"
          CCACHE_EXEC: /usr/bin/ccache
          CCACHE_DIR: /tmp/ccache
          CCACHE_TEMPDIR: /tmp/ccache/tmp
`
    : ''
}          TARGET_KERNEL_CONFIG: \${{ github.event.inputs.kernel_config || '${config.kernelConfig}' }}
        run: |
          cd ~/twrp
          ${config.useCcache ? 'mkdir -p /tmp/ccache/tmp && ccache -M 10G' : 'unset USE_CCACHE CCACHE_EXEC CCACHE_DIR'}
          set +u
          source build/envsetup.sh
          lunch "\${{ github.event.inputs.lunch_target || '${config.lunchTarget}' }}"
          set -u
          if command -v mka >/dev/null 2>&1; then
            mka recoveryimage
          else
            m recoveryimage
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

1. Создайте новый репозиторий на GitHub (например, \`twrp-dora\`).
2. Отправьте файлы в ветку \`main\`.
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

export function generateKernelPatch(): string {
  return `From: TWRP Build Studio <builder@users.noreply.github.com>
Subject: [PATCH] msm: mdss: fix fbdev mmap power cycle and backlight unlock for TWRP

1. Remove spurious mdss_fb_blank_blank(POWER_OFF) + mdss_fb_blank_unblank()
   inside mdss_fb_fbmem_ion_mmap(), which tore down the panel mid-mmap
   after open("/dev/graphics/fb0") already unblanked it and reset
   mfd->allow_bl_update = false.
2. In mdss_fb_update_backlight(), unlock mfd->allow_bl_update after the
   first frame commit even when unset_bl_level == U32_MAX, so recovery
   (which calls FBIOPAN_DISPLAY before writing sysfs lcd-backlight) can
   immediately enable the backlight instead of latching dark forever.
3. Guard mdss_smmu_dma_buf_attach() with IS_ERR_OR_NULL().

---
 drivers/video/fbdev/msm/mdss_fb.c | 13 +++++++------
 1 file changed, 7 insertions(+), 6 deletions(-)

diff --git a/drivers/video/fbdev/msm/mdss_fb.c b/drivers/video/fbdev/msm/mdss_fb.c
index 111111111111..222222222222 100644
--- a/drivers/video/fbdev/msm/mdss_fb.c
+++ b/drivers/video/fbdev/msm/mdss_fb.c
@@ -1807,10 +1807,13 @@ void mdss_fb_update_backlight(struct msm_fb_data_type *mfd)
 	struct mdss_panel_data *pdata;
 	u32 temp;
 	bool bl_notify = false;
 
-	if (mfd->unset_bl_level == U32_MAX)
+	mutex_lock(&mfd->bl_lock);
+	if (mfd->unset_bl_level == U32_MAX) {
+		mfd->allow_bl_update = true;
+		mutex_unlock(&mfd->bl_lock);
 		return;
-	mutex_lock(&mfd->bl_lock);
+	}
 	if (!mfd->allow_bl_update) {
 		pdata = dev_get_platdata(&mfd->pdev->dev);
 		if ((pdata) && (pdata->set_backlight)) {
@@ -2264,8 +2267,8 @@ static int mdss_fb_alloc_fb_ion_memory(struct msm_fb_data_type *mfd,
 
 		mfd->fb_attachment = mdss_smmu_dma_buf_attach(mfd->fbmem_buf,
 				&mfd->pdev->dev, domain);
-		if (IS_ERR(mfd->fb_attachment)) {
-			rc = PTR_ERR(mfd->fb_attachment);
+		if (IS_ERR_OR_NULL(mfd->fb_attachment)) {
+			rc = mfd->fb_attachment ? PTR_ERR(mfd->fb_attachment) : -ENODEV;
 			goto err_put;
 		}
 
@@ -2362,9 +2365,6 @@ static int mdss_fb_fbmem_ion_mmap(struct fb_info *info,
 		return -EOVERFLOW;
 	}
 
-	mdss_fb_blank_blank(mfd, MDSS_PANEL_POWER_OFF);
-	mdss_fb_blank_unblank(mfd);
-
 	if (!mfd->fbi->screen_base) {
 		rc = mdss_fb_alloc_fb_ion_memory(mfd, fb_size);
 		if (rc < 0) {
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
        'Полный GitHub Actions пайплайн: очистка раннера, синхронизация twrp-12.1, клонирование 5 веток, изоляция LineageOS 23.2 ROM-деревьев, патч и сборка ядра 4.19 и публикация recovery.img.',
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
        'Собирает чистое дерево device/sony/dora для TWRP 12.1 и применяет патч дисплея для ядра 4.19 без конфликтующих ROM-зависимостей.',
      content: generatePrepareScript(config),
    },
    {
      path: 'patches/kernel-4.19-twrp-recovery.patch',
      label: 'kernel-4.19-twrp-recovery.patch',
      language: 'diff',
      description:
        'Патч drivers/video/fbdev/msm/mdss_fb.c для ядра 4.19: убирает сброс питания панели при mmap и разблокирует подсветку в recovery.',
      content: generateKernelPatch(),
    },
    {
      path: `overlay/twrp_${config.deviceCodename}.mk`,
      label: `twrp_${config.deviceCodename}.mk`,
      language: 'makefile',
      description:
        'Автономный продуктовый Makefile для lunch twrp_dora-eng без наследования LineageOS tone.mk / hardware/broadcom.',
      content: generateTwrpDeviceMk(config),
    },
    {
      path: 'overlay/BoardConfigTwrp.mk',
      label: 'BoardConfigTwrp.mk',
      language: 'makefile',
      description:
        'Полный BoardConfig.mk для TWRP 12.1: архитектура msm8996, TW_FBIOPAN, смещения mkbootimg, сборка ядра 4.19 (tone_dora_defconfig) и FBE.',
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
