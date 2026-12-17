#!/usr/bin/env bash
set -euo pipefail

WORKSPACE_DIR="${1:-$(pwd)}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
DEVICE_DIR="${WORKSPACE_DIR}/device/sony/dora"
BOARD_CFG="${DEVICE_DIR}/BoardConfig.mk"
ANDROID_PRODUCTS="${DEVICE_DIR}/AndroidProducts.mk"

echo ">>> Applying TWRP twrp-12.1 overlay to ${DEVICE_DIR}"

# 1. Copy twrp_dora.mk & BoardConfigTwrp.mk
cp "${ROOT_DIR}/overlay/twrp_dora.mk" "${DEVICE_DIR}/twrp_dora.mk"
cp "${ROOT_DIR}/overlay/BoardConfigTwrp.mk" "${DEVICE_DIR}/BoardConfigTwrp.mk"

# 2. Install twrp.flags into recovery rootfs
mkdir -p "${DEVICE_DIR}/recovery/root/system/etc"
cp "${ROOT_DIR}/overlay/twrp.flags" "${DEVICE_DIR}/recovery/root/system/etc/twrp.flags"

# 3. Register twrp_dora.mk in AndroidProducts.mk
if ! grep -q "twrp_dora.mk" "${ANDROID_PRODUCTS}"; then
  cat << 'EOF' >> "${ANDROID_PRODUCTS}"

PRODUCT_MAKEFILES += \
    $(LOCAL_DIR)/twrp_dora.mk

COMMON_LUNCH_CHOICES += \
    twrp_dora-eng \
    twrp_dora-userdebug
EOF
fi

# 4. Patch BoardConfig.mk for inline kernel 4.19 compilation
sed -i 's/^TARGET_FORCE_PREBUILT_KERNEL := true/# TARGET_FORCE_PREBUILT_KERNEL := true (disabled for inline kernel 4.19 build)/g' "${BOARD_CFG}"
sed -i 's/^TARGET_PREBUILT_KERNEL :=/# TARGET_PREBUILT_KERNEL :=/g' "${BOARD_CFG}"

if ! grep -q "BoardConfigTwrp.mk" "${BOARD_CFG}"; then
  echo "" >> "${BOARD_CFG}"
  echo "-include device/sony/dora/BoardConfigTwrp.mk" >> "${BOARD_CFG}"
fi

# 5. Compatibility guard: tone-common references device/qcom/sepolicy-legacy-um
TONE_COMMON="${WORKSPACE_DIR}/device/sony/tone-common"
if [ -f "${TONE_COMMON}/BoardConfigCommon.mk" ]; then
  sed -i 's|^include device/qcom/sepolicy-legacy-um/SEPolicy.mk|-include device/qcom/sepolicy-legacy-um/SEPolicy.mk|g' "${TONE_COMMON}/BoardConfigCommon.mk"
fi

echo ">>> TWRP overlay applied successfully."
