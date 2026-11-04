// 临时诊断 6：单次右键后把光标平滑移到菜单上，实时观察是否失焦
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
    document.addEventListener("pointerenter", () => log("enter"));
    document.addEventListener("pointerleave", () => log("leave"));
    document.addEventListener("pointerdown", (e) => log("down" + e.button));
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
console.log(`${stamp()} 右键`);
await run(["-File", ".tmp-pet-click.ps1"]);
await new Promise((r) => setTimeout(r, 800));
await poll("打开后");
// 从宠物位置平滑移动到菜单卡片中心（约 500ms，60 步）
console.log(`${stamp()} 光标移向菜单卡片`);
await run(["-Command", `Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class MV3{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);}'; $sx=1781; $sy=972; for($i=1;$i -le 60;$i++){ [void][MV3]::SetCursorPos([int]($sx+(2046-$sx)*$i/60),[int]($sy+(1025-$sy)*$i/60)); Start-Sleep -Milliseconds 8 }`]);
for (let i = 0; i < 10; i++) {
  await new Promise((r) => setTimeout(r, 400));
  await poll(`移到菜单后 +${(i + 1) * 400}ms`);
}
console.log("DONE");
process.exit(0);
