#include "harness_common.h"
/* Runs the exported loader, makes every screen the way the exported actions do, then opens them one by one.
 * They are all made first, as in the C export, so animations are at the same frame in both. */
extern const char * xml_names[];
lv_obj_t * epixo_xml_init(void);
void xml_live(void);
int main(int argc, char ** argv)
{
    int w = atoi(argv[1]), h = atoi(argv[2]);
    lv_init();
    lv_display_t * d = mkdisp(w, h);
    if(!epixo_xml_init()) { printf("LOADER FAIL\n"); return 2; }
    lv_obj_t * made[64] = {lv_screen_active()};
    for(int i = 1; i < 64 && xml_names[i]; i++) {
        made[i] = lv_xml_create_screen(xml_names[i]);
        if(!made[i]) { printf("CREATE FAIL %s\n", xml_names[i]); return 3; }
    }
    for(int i = 0; i < 64 && xml_names[i]; i++) {
        lv_screen_load(made[i]);
        if(i == 0) xml_live();
        char path[512]; snprintf(path, sizeof path, "%s/%d.raw", argv[3], i);
        dump(d, path);
    }
    return 0;
}
