#include "lvgl.h"
#include "epixo_rt.h"
#include <stdlib.h>
#include <string.h>

#define EXPORT(name) __attribute__((export_name(#name)))

static lv_display_t * disp;
static lv_indev_t * indev;
static uint8_t * fb;
static int fb_w, fb_h;
static volatile int dirty;
static int ptr_x, ptr_y, ptr_down;
static int started;

static void flush_cb(lv_display_t * d, const lv_area_t * area, uint8_t * px)
{
    (void)area;
    (void)px;
    dirty = 1;
    lv_display_flush_ready(d);
}

static void read_cb(lv_indev_t * i, lv_indev_data_t * data)
{
    (void)i;
    data->point.x = ptr_x;
    data->point.y = ptr_y;
    data->state = ptr_down ? LV_INDEV_STATE_PRESSED : LV_INDEV_STATE_RELEASED;
}

static const lv_font_t * builtin(int size)
{
    switch(size) {
        case 12: return &lv_font_montserrat_12;
        case 14: return &lv_font_montserrat_14;
        case 18: return &lv_font_montserrat_18;
        case 20: return &lv_font_montserrat_20;
        case 22: return &lv_font_montserrat_22;
        case 24: return &lv_font_montserrat_24;
        case 26: return &lv_font_montserrat_26;
        case 28: return &lv_font_montserrat_28;
        case 30: return &lv_font_montserrat_30;
        case 32: return &lv_font_montserrat_32;
        case 34: return &lv_font_montserrat_34;
        case 36: return &lv_font_montserrat_36;
        case 38: return &lv_font_montserrat_38;
        case 40: return &lv_font_montserrat_40;
        case 42: return &lv_font_montserrat_42;
        case 44: return &lv_font_montserrat_44;
        case 46: return &lv_font_montserrat_46;
        case 48: return &lv_font_montserrat_48;
        default: return &lv_font_montserrat_16;
    }
}

/* Fonts the page has loaded. They live in LVGL's own memory, so ep_init starts again with none. */
#define MAX_FONTS 512
static struct { char face[24]; int size; lv_font_t * font; } fonts[MAX_FONTS];
static int font_count;

static const lv_font_t * find_font(const char * face, int size)
{
    for(int i = 0; i < font_count; i++) {
        if(fonts[i].size == size && !strcmp(fonts[i].face, face)) return fonts[i].font;
    }
    return NULL;
}

EXPORT(ep_font_load) int ep_font_load(const char * face, int size, void * data, int len)
{
    if(find_font(face, size)) return 1;
    lv_mem_monitor_t mem;
    lv_mem_monitor(&mem);
    if(font_count == MAX_FONTS || mem.free_biggest_size < (size_t)len * 2) return 0;
    lv_font_t * f = lv_binfont_create_from_buffer(data, (uint32_t)len);
    if(!f) return 0;
    f->fallback = builtin(size);
    lv_strlcpy(fonts[font_count].face, face, sizeof(fonts[0].face));
    fonts[font_count].size = size;
    fonts[font_count++].font = f;
    return 1;
}

EXPORT(ep_init) int ep_init(int w, int h)
{
    if(started) {
        epixo_rt_reset();
        lv_deinit();
        free(fb);
        fb = NULL;
    }
    lv_init();
    font_count = 0;
    fb_w = w;
    fb_h = h;
    size_t sz = (size_t)w * (size_t)h * 2;
    fb = (uint8_t *)malloc(sz);
    if(!fb) return 0;
    disp = lv_display_create(w, h);
    lv_display_set_color_format(disp, LV_COLOR_FORMAT_RGB565);
    lv_display_set_buffers(disp, fb, NULL, (uint32_t)sz, LV_DISPLAY_RENDER_MODE_DIRECT);
    lv_display_set_flush_cb(disp, flush_cb);
    indev = lv_indev_create();
    lv_indev_set_type(indev, LV_INDEV_TYPE_POINTER);
    lv_indev_set_read_cb(indev, read_cb);
    epixo_rt_init();
    epixo_rt_set_fonts(find_font);
    started = 1;
    dirty = 1;
    return 1;
}

EXPORT(ep_fb) uint8_t * ep_fb(void) { return fb; }

EXPORT(ep_alloc) char * ep_alloc(int n) { return (char *)malloc((size_t)n); }

EXPORT(ep_free) void ep_free(char * p) { free(p); }

EXPORT(ep_exec) void ep_exec(const char * s) { epixo_rt_exec(s); }

EXPORT(ep_pointer) void ep_pointer(int x, int y, int down)
{
    ptr_x = x;
    ptr_y = y;
    ptr_down = down;
}

EXPORT(ep_tick) int ep_tick(int ms)
{
    lv_tick_inc((uint32_t)ms);
    lv_timer_handler();
    int d = dirty;
    dirty = 0;
    return d;
}

EXPORT(ep_refresh) void ep_refresh(void)
{
    lv_obj_invalidate(lv_screen_active());
    lv_refr_now(disp);
    dirty = 1;
}

EXPORT(ep_active) int ep_active(void)
{
    lv_obj_t * a = lv_screen_active();
    for(int i = 0; i < 4096; i++) {
        lv_obj_t * s = epixo_rt_screen(i);
        if(s && s == a) return i;
    }
    return -1;
}

EXPORT(ep_value) int ep_value(int id) { return epixo_rt_widget_value(id); }

EXPORT(ep_text_width) int ep_text_width(int size, const char * s, const char * face)
{
    const lv_font_t * f = face ? find_font(face, size) : NULL;
    if(!f) f = builtin(size);
    lv_point_t p;
    lv_text_get_size(&p, s, f, 0, 0, LV_COORD_MAX, LV_TEXT_FLAG_NONE);
    return p.x;
}
