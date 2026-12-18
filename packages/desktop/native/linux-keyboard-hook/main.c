/*
 * Linux X11 全局热键键盘钩子 helper（XGrabKey，down/up 两相 + 全局吞键）。
 * 协议：quin-keyboard-hook [--keysym 0xffea] [--no-swallow]
 * 默认 keysym 为 XK_Alt_R；Wayland 不提供全局吞键，主进程降级为 globalShortcut。
 * stdout 每行一行 JSON：{"type":"down"} / {"type":"up"}。
 */
#include <X11/Xlib.h>
#include <X11/keysym.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

static volatile sig_atomic_t running = 1;

static void handle_signal(int signum) {
    (void)signum;
    running = 0;
}

int main(int argc, char **argv) {
    unsigned long keysym = XK_Alt_R;
    int swallow = 1;
    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--keysym") == 0 && i + 1 < argc) {
            keysym = strtoul(argv[++i], NULL, 0);
        } else if (strcmp(argv[i], "--no-swallow") == 0) {
            swallow = 0;
        }
    }
    Display *display = XOpenDisplay(NULL);
    if (!display) {
        fprintf(stderr, "cannot open X11 display\n");
        return 1;
    }
    Window root = DefaultRootWindow(display);
    KeyCode keycode = XKeysymToKeycode(display, (KeySym)keysym);
    if (keycode == 0) {
        fprintf(stderr, "unsupported keysym: %lu\n", keysym);
        XCloseDisplay(display);
        return 1;
    }
    XGrabKey(display, keycode, AnyModifier, root, True, GrabModeAsync, GrabModeAsync);
    XSelectInput(display, root, KeyPressMask | KeyReleaseMask);
    XSync(display, False);
    signal(SIGINT, handle_signal);
    signal(SIGTERM, handle_signal);
    while (running) {
        XEvent event;
        XNextEvent(display, &event);
        if (event.type != KeyPress && event.type != KeyRelease) continue;
        XKeyEvent *key = (XKeyEvent *)&event;
        const char *type = event.type == KeyPress ? "down" : "up";
        printf("{\"type\":\"%s\"}\n", type);
        fflush(stdout);
        if (!swallow) {
            XAllowEvents(display, ReplayKeyboard, CurrentTime);
        }
        XFlush(display);
    }
    XUngrabKey(display, keycode, AnyModifier, root);
    XCloseDisplay(display);
    return 0;
}
