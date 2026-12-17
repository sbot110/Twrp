# Copyright (C) 2026 Sony Tone TWRP Build Configuration
# Target: Sony Xperia X Performance (dora)

$(call inherit-product, $(SRC_TARGET_DIR)/product/core_64_bit.mk)
$(call inherit-product, $(SRC_TARGET_DIR)/product/base.mk)

# Inherit device configuration
$(call inherit-product, device/sony/dora/device.mk)

# Inherit common TWRP configuration (twrp-12.1)
$(call inherit-product, vendor/twrp/config/common.mk)

# Device identifiers
PRODUCT_NAME := twrp_dora
PRODUCT_DEVICE := dora
PRODUCT_BRAND := Sony
PRODUCT_MODEL := Xperia X Performance
PRODUCT_MANUFACTURER := Sony
TARGET_VENDOR := sony
