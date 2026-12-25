/*
 * Linux X11 全局热键键盘钩子 helper（XGrabKey，down/up 两相 + 全局吞键）。
 * 协议：quin-keyboard-hook [--keysym 0xffea] [--modifiers ctrl,alt,shift] [--no-swallow]
 * 默认 keysym 为 XK_Alt_R；--modifiers 非空时为组合键模式（精确修饰匹配，忽略 Lock/NumLock）；
 * 按住产生的 auto-repeat 只吞不发 down（XkbSetDetectableAutoRepeat）。
 * Wayland 不提供全局吞键，主进程降级为 globalShortcut。
 * stdout 每行一行 JSON：{"type":"down"} / {"type":"up"}。
 */
#include <X11/Xlib.h>
#include <X11/XKBlib.h>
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
    unsigned int required_mask = 0;
    int has_modifiers = 0;
    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--keysym") == 0 && i + 1 < argc) {
            keysym = strtoul(argv[++i], NULL, 0);
        } else if (strcmp(argv[i], "--modifiers") == 0 && i + 1 < argc) {
            char *spec = strdup(argv[++i]);
            if (spec) {
                char *saveptr = NULL;
                for (char *token = strtok_r(spec, ",", &saveptr); token;
                     token = strtok_r(NULL, ",", &saveptr)) {
                    if (strcmp(token, "ctrl") == 0) {
                        required_mask |= ControlMask;
                    } else if (strcmp(token, "alt") == 0) {
                        // 常规 X11 映射里 Alt_L/Alt_R 在 Mod1。
                        required_mask |= Mod1Mask;
                    } else if (strcmp(token, "shift") == 0) {
                        required_mask |= ShiftMask;
                    }
                    /* "cmd" 在 X11 无标准对应；调用方不会生成。 */
                }
                free(spec);
            }
            has_modifiers = required_mask != 0;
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
    if (!has_modifiers) {
        // 裸键（右 Alt 等修饰键）：沿用 AnyModifier 抓取。
        XGrabKey(display, keycode, AnyModifier, root, True, GrabModeAsync, GrabModeAsync);
    } else {
        // 组合键：精确抓取「修饰集合 + CapsLock/NumLock 变体」；其它修饰组合不抓。
        unsigned int extras[4] = {0, LockMask, Mod2Mask, LockMask | Mod2Mask};
        for (int i = 0; i < 4; i++) {
            XGrabKey(display, keycode, required_mask | extras[i], root, True, GrabModeAsync,
                     GrabModeAsync);
        }
        // 可检测的 auto-repeat：按住时只发 KeyPress（不产生伪 KeyRelease），避免把重复当松手。
        Bool supported = False;
        XkbSetDetectableAutoRepeat(display, True, &supported);
    }
    XSelectInput(display, root, KeyPressMask | KeyReleaseMask);
    XSync(display, False);
    signal(SIGINT, handle_signal);
    signal(SIGTERM, handle_signal);
    /* 组合键模式下主键是否处于按下状态（用于去重 repeat、并在 keyRelease 时判定归属）。 */
    int key_down = 0;
    while (running) {
        XEvent event;
        XNextEvent(display, &event);
        if (event.type != KeyPress && event.type != KeyRelease) continue;
        XKeyEvent *key = (XKeyEvent *)&event;
        if (has_modifiers) {
            if (event.type == KeyPress) {
                // 精确匹配：忽略 Lock/NumLock 这类辅助修饰位。
                unsigned int state = key->state & (ShiftMask | ControlMask | Mod1Mask | Mod4Mask);
                if (state != required_mask) continue;
                if (key_down) continue;
                key_down = 1;
                printf("{\"type\":\"down\"}\n");
                fflush(stdout);
            } else {
                // 松开主键时修饰键可能已经先松开（state 不含修饰）：按按下状态判定归属。
                if (!key_down) continue;
                key_down = 0;
                printf("{\"type\":\"up\"}\n");
                fflush(stdout);
            }
        } else {
            const char *type = event.type == KeyPress ? "down" : "up";
            printf("{\"type\":\"%s\"}\n", type);
            fflush(stdout);
        }
        if (!swallow) {
            XAllowEvents(display, ReplayKeyboard, CurrentTime);
        }
        XFlush(display);
    }
    XUngrabKey(display, keycode, AnyModifier, root);
    XCloseDisplay(display);
    return 0;
}
