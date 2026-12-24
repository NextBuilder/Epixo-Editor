#include "harness_common.h"
/* Runs the exported loader, then opens every screen the way the exported actions do. */
extern const char * xml_names[];
lv_obj_t * epixo_xml_init(void);
void xml_live(void);
int main(int argc, char ** argv)
{
    int w = atoi(argv[1]), h = atoi(argv[2]);
    lv_init();
    lv_display_t * d = mkdisp(w, h);
    if(!epixo_xml_init()) { printf("LOADER FAIL\n"); return 2; }
    for(int i = 0; xml_names[i]; i++) {
        lv_obj_t * s = i ? lv_xml_create_screen(xml_names[i]) : lv_screen_active();
        if(!s) { printf("CREATE FAIL %s\n", xml_names[i]); return 3; }
        lv_screen_load(s);
        if(i == 0) xml_live();
        char path[512]; snprintf(path, sizeof path, "%s/%d.raw", argv[3], i);
        dump(d, path);
    }
    return 0;
}
