#pragma once
#include <Arduino.h>
typedef int esp_err_t;
typedef int spi_host_device_t;
typedef void* spi_device_handle_t;
enum { ESP_OK = 0, SPI2_HOST = 1, SPI_DMA_CH_AUTO = 3, SPICOMMON_BUSFLAG_MASTER = 1, SPICOMMON_BUSFLAG_QUAD = 2, SPI_DEVICE_HALFDUPLEX = 16, SPI_DEVICE_NO_DUMMY = 64 };
enum { SPI_TRANS_MODE_QIO = 2, SPI_TRANS_VARIABLE_CMD = 32, SPI_TRANS_VARIABLE_ADDR = 64, SPI_TRANS_VARIABLE_DUMMY = 128 };
#define portMAX_DELAY 0xFFFFFFFFu
struct spi_bus_config_t { int mosi_io_num, miso_io_num, sclk_io_num, quadwp_io_num, quadhd_io_num, max_transfer_sz; uint32_t flags; };
struct spi_device_interface_config_t { uint8_t command_bits, address_bits, mode; int clock_speed_hz, spics_io_num, queue_size; uint32_t flags; };
struct spi_transaction_t { uint32_t flags; uint16_t cmd; uint64_t addr; size_t length; const void* tx_buffer; };
struct spi_transaction_ext_t { spi_transaction_t base; uint8_t command_bits, address_bits, dummy_bits; };
inline esp_err_t spi_bus_initialize(spi_host_device_t, const spi_bus_config_t*, int) { return ESP_OK; }
inline esp_err_t spi_bus_add_device(spi_host_device_t, const spi_device_interface_config_t*, spi_device_handle_t* h) { *h = h; return ESP_OK; }
inline void spi_device_acquire_bus(spi_device_handle_t, uint32_t) {}
inline void spi_device_release_bus(spi_device_handle_t) {}
esp_err_t spi_device_queue_trans(spi_device_handle_t, spi_transaction_t*, uint32_t);
esp_err_t spi_device_get_trans_result(spi_device_handle_t, spi_transaction_t**, uint32_t);
esp_err_t spi_device_polling_transmit(spi_device_handle_t, spi_transaction_t*);
