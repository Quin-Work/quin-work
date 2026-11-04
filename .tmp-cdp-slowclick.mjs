// 临时诊断 7：菜单可见时进行一次「慢右键」（按下保持 500ms 再松开），实时观察
const targets = await (await fetch("http://127.0.0.1:9229/json")).json();
const find = (title) => targets.find((t) => t.title === title && t.type === "page");
function connect(title) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(find(title).webSocketDebuggerUrl);
    let id = 0;
    const pending = new Map();
    const listeners = [];
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { ok, fail } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? fail(new Error(JSON.stringify(msg.error))) : ok(msg.result);
        return;
      }
      for (const fn of listeners) fn(msg);
    };
    ws.onopen = () => {
      const send = (method, params = {}) =>
        new Promise((ok, fail) => {
          const n = ++id;
          pending.set(n, { ok, fail });
          ws.send(JSON.stringify({ id: n, method, params }));
        });
      resolve({ ws, send, on: (fn) => listeners.push(fn), evaluate: async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result?.value });
    };
    ws.onerror = reject;
  });
}
const menu = await connect("Quin Pet Menu");
const pet = await connect("Quin Pet");
const start = Date.now();
const stamp = () => String(Date.now() - start).padStart(6);
for (const [name, conn] of [["menu", menu], ["pet", pet]]) {
  await conn.send("Runtime.enable");
  conn.on((msg) => {
    if (msg.method === "Runtime.consoleAPICalled") {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ");
      if (text.startsWith("EV")) console.log(`${stamp()} [${name}] ${text}`);
    }
  });
}
await menu.evaluate(`
  if (!window.__evtHooked) { window.__evtHooked = true;
    const log = (k) => console.log("EV", Math.round(performance.now()), k);
    window.addEventListener("focus", () => log("focus"));
    window.addEventListener("blur", () => log("blur"));
    document.addEventListener("visibilitychange", () => log("vis=" + document.visibilityState));
  }
  "ok"
`);
await pet.evaluate(`
  if (!window.__evtHooked) { window.__evtHooked = true;
    const log = (k) => console.log("EV", Math.round(performance.now()), k);
    window.addEventListener("focus", () => log("focus"));
    window.addEventListener("blur", () => log("blur"));
    window.addEventListener("contextmenu", () => log("ctxmenu"));
    document.addEventListener("pointerdown", (e) => log("down" + e.button));
    document.addEventListener("pointerup", (e) => log("up" + e.button));
  }
  "ok"
`);
const { spawn } = await import("node:child_process");
const run = (args) => new Promise((res) => {
  const c = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", ...args], { stdio: "inherit" });
  c.on("exit", res);
});
const poll = async (label) => {
  const m = await menu.evaluate(`document.hasFocus() + "|" + document.visibilityState`);
  console.log(`${stamp()} ${label} menu=${m}`);
};
// 确保菜单可见：直接调用渲染页的 openMenu（等价右键，但不受穿透状态影响）
await pet.evaluate(`window.desktopPet.openMenu(); "opened"`);
await new Promise((r) => setTimeout(r, 800));
await poll("菜单应为可见");

console.log(`${stamp()} 慢右键：按下保持 500ms 再松开`);
await run(["-Command", `Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class SLOW{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern void mouse_event(uint f,int dx,int dy,uint d,UIntPtr e);}'; [void][SLOW]::SetCursorPos(1781,972); Start-Sleep -Milliseconds 200; [SLOW]::mouse_event(0x0008,0,0,0,[UIntPtr]::Zero); Start-Sleep -Milliseconds 500; [SLOW]::mouse_event(0x0010,0,0,0,[UIntPtr]::Zero); Write-Output "slow-right-click done"`]);
for (let i = 0; i < 12; i++) {
  await new Promise((r) => setTimeout(r, 250));
  await poll(`+${(i + 1) * 250}ms`);
}
console.log("DONE");
process.exit(0);
