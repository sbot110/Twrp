# TWRP 12.1 Overlay for Sony Xperia X Performance (dora)
# Generated for minimal-manifest-twrp (twrp-12.1)

# Recovery partition & ramdisk
BOARD_RECOVERYIMAGE_PARTITION_SIZE := 67108864
BOARD_RAMDISK_USE_XZ := true
TARGET_RECOVERY_PIXEL_FORMAT := RGBX_8888
TW_THEME := portrait_hdpi
RECOVERY_SDCARD_ON_DATA := true
BOARD_HAS_NO_REAL_SDCARD := false

# Kernel 4.19 build configuration
BOARD_KERNEL_IMAGE_NAME := Image.gz-dtb
TARGET_KERNEL_CONFIG := tone_dora_defconfig
TARGET_KERNEL_SOURCE := kernel/sony/msm8996-4.19
TARGET_FORCE_PREBUILT_KERNEL := false
TARGET_PREBUILT_KERNEL :=
TARGET_KERNEL_ARCH := arm64
TARGET_KERNEL_HEADER_ARCH := arm64
TARGET_KERNEL_CLANG_COMPILE := true
TARGET_KERNEL_CLANG_VERSION := r416183b
TARGET_KERNEL_LLVM_BINUTILS := false

# Display & Hardware controls
TW_BRIGHTNESS_PATH := "/sys/class/leds/lcd-backlight/brightness"
TW_MAX_BRIGHTNESS := 255
TW_DEFAULT_BRIGHTNESS := 160
TW_INPUT_BLACKLIST := "hbtp_vm"
TW_USE_TOOLBOX := true
TARGET_RECOVERY_QCOM_RTC_FIX := true
TW_INCLUDE_NTFS_3G := true
TW_EXTRA_LANGUAGES := true
TW_EXCLUDE_APEX := true

# Encryption / FBE & Keymaster support
TW_INCLUDE_CRYPTO := true
TW_INCLUDE_CRYPTO_FBE := true
TW_INCLUDE_FBE_METADATA_DECRYPT := true
BOARD_USES_QCOM_FBE_DECRYPTION := true
TW_USE_FSCRYPT_POLICY := 1

# TWRP fstab override
TARGET_RECOVERY_FSTAB := device/sony/dora/recovery/root/system/etc/twrp.flags

ALLOW_MISSING_DEPENDENCIES := true
