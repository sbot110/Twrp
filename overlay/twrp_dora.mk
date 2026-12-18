# Copyright (C) 2026 Sony Tone TWRP Build Configuration
# Target: Sony Xperia X Performance (dora)
# Standalone TWRP twrp-12.1 product makefile (avoids LineageOS 23.2 ROM-only includes)

$(call inherit-product, $(SRC_TARGET_DIR)/product/core_64_bit.mk)
$(call inherit-product, $(SRC_TARGET_DIR)/product/base.mk)

# Inherit common TWRP configuration (twrp-12.1)
$(call inherit-product, vendor/twrp/config/common.mk)

# Device identifiers
PRODUCT_NAME := twrp_dora
PRODUCT_DEVICE := dora
PRODUCT_BRAND := Sony
PRODUCT_MODEL := Xperia X Performance
PRODUCT_MANUFACTURER := Sony
TARGET_VENDOR := sony

# USB configfs & recovery properties (from tone-common)
PRODUCT_PROPERTY_OVERRIDES += \
    ro.usb.pid_suffix=1df \
    sys.usb.configfs=1 \
    sys.usb.controller=6a00000.dwc3
