// 上游 a4b44451 packages/web/src/web-remote-control/ui/webRemoteControlSwitchAccountDialog.tsx
//
// Quin 适配点（登录排除）：上游这个文件本来就不碰鉴权服务——它只负责确认弹窗，
// 真正的登出由调用方传入的 `onConfirm` 执行。因此这里保持原签名，不引入 `#src/auth`，
// 也不在本文件里调用 `webAuthService.logout/login`；第 3 批接线时由入口决定
// 「切换账号」是回到宿主登录页还是清本地会话。
// 另外：`@zcode/ui/button` / `@zcode/ui/dialog` → `@quin/ui`；文案里的品牌名未出现，原样保留。
import type { ReactElement } from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@quin/ui";
import type { WebRemoteControlScreenLocale } from "../domain/webRemoteControlScreenCopy.js";

const copyByLocale = {
  "zh-CN": {
    title: "切换账号？",
    description: "将退出当前手机网页端账号，返回登录页。电脑端仍保持登录。",
    cancel: "取消",
    confirm: "退出并切换",
  },
  "en-US": {
    title: "Switch account?",
    description:
      "You will sign out of this mobile web session and return to the sign-in page. Your computer will stay signed in.",
    cancel: "Cancel",
    confirm: "Sign out & switch",
  },
};

/** 设备页/失败页的「切换账号」二次确认；不自己执行登出，只把确认结果交给 `onConfirm`。 */
export function WebRemoteControlSwitchAccountDialog({
  children,
  locale,
  onConfirm,
}: {
  children: ReactElement;
  locale: WebRemoteControlScreenLocale;
  onConfirm(): void;
}) {
  const copy = copyByLocale[locale];
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent showCloseButton={false} className="gap-6 p-6 sm:max-w-sm">
        <DialogHeader className="gap-3">
          <DialogTitle className="text-ui-lg">{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-auto min-h-11 whitespace-normal"
            >
              {copy.cancel}
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button
              type="button"
              size="lg"
              className="h-auto min-h-11 whitespace-normal"
              onClick={onConfirm}
            >
              {copy.confirm}
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
