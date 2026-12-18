/*
 * Linux X11 截图采集 / 前台窗口 / 滚轮注入 helper（XGetImage + XTest）。
 * 协议：
 *   quin-capture foreground → {"ok":true,"x":..,"y":..,"width":..,"height":..}
 *   quin-capture capture --x X --y Y --w W --h H --out file.ppm → {"ok":true,"path":"..."}
 *   quin-capture scroll --dy N → {"ok":true}
 * 采集输出为 PPM（P6），由调用方转 PNG；Wayland 下不可用，主进程给出明确提示。
 * 编译：cc -O2 -o quin-capture main.c -lX11 -lXtst
 */
#include <X11/Xatom.h>
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <X11/extensions/XTest.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char **argv) {
    if (argc < 2) {
        printf("{\"ok\":false,\"error\":\"usage\"}\n");
        return 1;
    }
    Display *display = XOpenDisplay(NULL);
    if (!display) {
        printf("{\"ok\":false,\"error\":\"cannot open display\"}\n");
        return 1;
    }
    int screen = DefaultScreen(display);
    Window root = RootWindow(display, screen);
    if (strcmp(argv[1], "foreground") == 0) {
        Atom active = XInternAtom(display, "_NET_ACTIVE_WINDOW", False);
        Atom type;
        int format;
        unsigned long count, remaining;
        unsigned char *data = NULL;
        if (XGetWindowProperty(display, root, active, 0, 1, False, XA_WINDOW, &type, &format, &count, &remaining, &data) == Success && data) {
            Window win = *(Window *)data;
            XFree(data);
            XWindowAttributes attrs;
            if (win && XGetWindowAttributes(display, win, &attrs)) {
                printf("{\"ok\":true,\"x\":%d,\"y\":%d,\"width\":%d,\"height\":%d}\n",
                       attrs.x, attrs.y, attrs.width, attrs.height);
                XCloseDisplay(display);
                return 0;
            }
        }
        printf("{\"ok\":false,\"error\":\"no active window\"}\n");
        XCloseDisplay(display);
        return 1;
    }
    if (strcmp(argv[1], "capture") == 0) {
        int x = 0, y = 0, w = 0, h = 0;
        const char *out = NULL;
        for (int i = 2; i < argc - 1; i += 2) {
            if (strcmp(argv[i], "--x") == 0) x = atoi(argv[i + 1]);
            else if (strcmp(argv[i], "--y") == 0) y = atoi(argv[i + 1]);
            else if (strcmp(argv[i], "--w") == 0) w = atoi(argv[i + 1]);
            else if (strcmp(argv[i], "--h") == 0) h = atoi(argv[i + 1]);
            else if (strcmp(argv[i], "--out") == 0) out = argv[i + 1];
        }
        if (w <= 0 || h <= 0 || !out) {
            printf("{\"ok\":false,\"error\":\"invalid region\"}\n");
            XCloseDisplay(display);
            return 1;
        }
        XImage *image = XGetImage(display, root, x, y, (unsigned)w, (unsigned)h, AllPlanes, ZPixmap);
        if (!image) {
            printf("{\"ok\":false,\"error\":\"XGetImage failed\"}\n");
            XCloseDisplay(display);
            return 1;
        }
        FILE *fp = fopen(out, "wb");
        if (!fp) {
            XDestroyImage(image);
            XCloseDisplay(display);
            printf("{\"ok\":false,\"error\":\"cannot open output\"}\n");
            return 1;
        }
        fprintf(fp, "P6\n%d %d\n255\n", w, h);
        for (int row = 0; row < h; row++) {
            for (int col = 0; col < w; col++) {
                unsigned long pixel = XGetPixel(image, col, row);
                unsigned char rgb[3] = {
                    (unsigned char)((pixel & image->red_mask) >> 16),
                    (unsigned char)((pixel & image->green_mask) >> 8),
                    (unsigned char)(pixel & image->blue_mask),
                };
                fwrite(rgb, 1, 3, fp);
            }
        }
        fclose(fp);
        XDestroyImage(image);
        XCloseDisplay(display);
        printf("{\"ok\":true,\"path\":\"%s\"}\n", out);
        return 0;
    }
    if (strcmp(argv[1], "scroll") == 0) {
        int dy = 0;
        for (int i = 2; i < argc - 1; i += 2) {
            if (strcmp(argv[i], "--dy") == 0) dy = atoi(argv[i + 1]);
        }
        int button = dy > 0 ? 4 : 5;
        int steps = dy < 0 ? -dy : dy;
        if (steps == 0) steps = 1;
        for (int i = 0; i < steps; i++) {
            XTestFakeButtonEvent(display, button, True, 0);
            XTestFakeButtonEvent(display, button, False, 0);
        }
        XFlush(display);
        XCloseDisplay(display);
        printf("{\"ok\":true}\n");
        return 0;
    }
    printf("{\"ok\":false,\"error\":\"unknown command\"}\n");
    XCloseDisplay(display);
    return 1;
}
