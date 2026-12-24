#include "harness_common.h"
#include "epixo_rt.h"
#ifdef EPIXO_FONTS
const lv_font_t * epixo_fonts(const char * face, int size);
#endif
int main(int argc, char ** argv)
{
    int w = atoi(argv[1]), h = atoi(argv[2]);
    FILE * f = fopen(argv[3], "rb");
    fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
    char * s = malloc(n + 1); fread(s, 1, n, f); s[n] = 0; fclose(f);
    lv_init();
    lv_display_t * d = mkdisp(w, h);
    epixo_rt_init();
#ifdef EPIXO_FONTS
    epixo_rt_set_fonts(epixo_fonts);
#endif
    epixo_rt_exec(s);
    for(int i = 4; i < argc; i += 2) {
        char cmd[32]; snprintf(cmd, sizeof cmd, "L\t%s", argv[i]);
        epixo_rt_line(cmd);
        dump(d, argv[i + 1]);
    }
    return 0;
}
