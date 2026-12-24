#ifndef EPIXO_RT_H
#define EPIXO_RT_H

#include "lvgl.h"

#ifdef __cplusplus
extern "C" {
#endif

void epixo_rt_init(void);
void epixo_rt_exec(const char * script);
void epixo_rt_line(char * line);
void epixo_rt_reset(void);
lv_obj_t * epixo_rt_screen(int id);
int epixo_rt_widget_value(int id);

/* Fonts other than the built-in Montserrat. The callback gets a font name and a size and returns the font,
 * or NULL to use Montserrat at that size. */
typedef const lv_font_t * (*epixo_rt_font_cb_t)(const char * face, int size);
void epixo_rt_set_fonts(epixo_rt_font_cb_t cb);

#ifdef __cplusplus
}
#endif

#endif
