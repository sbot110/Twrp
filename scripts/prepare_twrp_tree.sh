#!/usr/bin/env bash
set -euo pipefail

WORKSPACE_DIR="${1:-$(pwd)}"
SOURCES_DIR="${2:-${HOME}/twrp-sources}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
DEVICE_DIR="${WORKSPACE_DIR}/device/sony/dora"

echo ">>> Assembling clean TWRP twrp-12.1 device tree at ${DEVICE_DIR}"
echo ">>> Source repos staged at ${SOURCES_DIR}"

rm -rf "${DEVICE_DIR}"
mkdir -p "${DEVICE_DIR}/recovery/root/system/etc"
mkdir -p "${DEVICE_DIR}/recovery/root/vendor/etc"
mkdir -p "${DEVICE_DIR}/recovery/root/vendor/usr/idc"
mkdir -p "${DEVICE_DIR}/recovery/root/vendor/bin"
mkdir -p "${DEVICE_DIR}/recovery/root/vendor/lib64/hw"

# 1. Install clean standalone TWRP product & board configs
cp "${ROOT_DIR}/overlay/twrp_dora.mk" "${DEVICE_DIR}/twrp_dora.mk"
cp "${ROOT_DIR}/overlay/BoardConfigTwrp.mk" "${DEVICE_DIR}/BoardConfig.mk"
cp "${ROOT_DIR}/overlay/twrp.flags" "${DEVICE_DIR}/recovery/root/system/etc/twrp.flags"

cat << 'EOF' > "${DEVICE_DIR}/AndroidProducts.mk"
PRODUCT_MAKEFILES := \
    $(LOCAL_DIR)/twrp_dora.mk

COMMON_LUNCH_CHOICES := \
    twrp_dora-eng \
    twrp_dora-userdebug
EOF

cat << 'EOF' > "${DEVICE_DIR}/Android.mk"
LOCAL_PATH := $(call my-dir)

ifeq ($(TARGET_DEVICE),dora)
include $(call all-subdir-makefiles,$(LOCAL_PATH))
endif
EOF

# 2. Extract recovery-specific assets from sbot110 Lineageos-23.2 repos
TONE_SRC="${SOURCES_DIR}/device/sony/tone-common"
DORA_SRC="${SOURCES_DIR}/device/sony/dora"
VENDOR_SRC="${SOURCES_DIR}/vendor/sony"

if [ -f "${TONE_SRC}/rootdir/etc/fstab.qcom" ]; then
  cp "${TONE_SRC}/rootdir/etc/fstab.qcom" "${DEVICE_DIR}/recovery/root/system/etc/recovery.fstab"
else
  cp "${ROOT_DIR}/overlay/twrp.flags" "${DEVICE_DIR}/recovery/root/system/etc/recovery.fstab"
fi

if [ -f "${TONE_SRC}/recovery/init.recovery.usb.rc" ]; then
  cp "${TONE_SRC}/recovery/init.recovery.usb.rc" "${DEVICE_DIR}/recovery/root/init.recovery.qcom.rc"
fi

if [ -f "${TONE_SRC}/rootdir/etc/ueventd.qcom.rc" ]; then
  cp "${TONE_SRC}/rootdir/etc/ueventd.qcom.rc" "${DEVICE_DIR}/recovery/root/ueventd.qcom.rc"
fi

if [ -f "${DORA_SRC}/rootdir/vendor/etc/thermanager.xml" ]; then
  cp "${DORA_SRC}/rootdir/vendor/etc/thermanager.xml" "${DEVICE_DIR}/recovery/root/vendor/etc/thermanager.xml"
fi

if [ -f "${DORA_SRC}/idc/clearpad.idc" ]; then
  cp "${DORA_SRC}/idc/clearpad.idc" "${DEVICE_DIR}/recovery/root/vendor/usr/idc/clearpad.idc"
fi

# Apply TWRP recovery kernel 4.19 patches cleanly
KERNEL_DIR="${WORKSPACE_DIR}/kernel/sony/msm8996"
if [ -d "${ROOT_DIR}/patches" ] && [ -d "${KERNEL_DIR}/.git" ]; then
  for patch_file in "${ROOT_DIR}"/patches/*.patch; do
    [ -e "${patch_file}" ] || continue
    if git -C "${KERNEL_DIR}" apply --reverse --check "${patch_file}" >/dev/null 2>&1; then
      echo ">>> Kernel patch already applied: $(basename "${patch_file}")"
    else
      echo ">>> Applying kernel patch: $(basename "${patch_file}")"
      git -C "${KERNEL_DIR}" apply --check "${patch_file}"
      git -C "${KERNEL_DIR}" apply "${patch_file}"
    fi
  done
fi

# Verify inline kernel defconfig exists
ls -la "${KERNEL_DIR}/arch/arm64/configs/tone_dora_defconfig"

# 3. Stage selected recovery crypto/QSEE blobs from vendor/sony without LineageOS 23.2 Android.bp conflicts
VENDOR_TONE="${VENDOR_SRC}/tone-common/proprietary/vendor"
for bin in qseecomd; do
  if [ -f "${VENDOR_TONE}/bin/${bin}" ]; then
    cp "${VENDOR_TONE}/bin/${bin}" "${DEVICE_DIR}/recovery/root/vendor/bin/${bin}"
  fi
done
for lib in libQSEEComAPI.so libtime_genoff.so; do
  if [ -f "${VENDOR_TONE}/lib64/${lib}" ]; then
    cp "${VENDOR_TONE}/lib64/${lib}" "${DEVICE_DIR}/recovery/root/vendor/lib64/${lib}"
  fi
done
if [ -f "${VENDOR_TONE}/lib64/hw/gatekeeper.msm8996.so" ]; then
  cp "${VENDOR_TONE}/lib64/hw/gatekeeper.msm8996.so" "${DEVICE_DIR}/recovery/root/vendor/lib64/hw/gatekeeper.msm8996.so"
fi

echo ">>> Clean TWRP twrp-12.1 device tree ready:"
find "${DEVICE_DIR}" -maxdepth 4 -type f | sort
