// 临时诊断 2：右键后移动光标离开宠物/菜单，观察菜单是否失焦
const targets = await (await fetch("http://127.0.0.1:9229/json")).json();
const find = (title) => targets.find((t) => t.title === title && t.type === "page");
function connect(title) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(find(title).webSocketDebuggerUrl);
    let id = 0;
    const pending = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { ok, fail } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? fail(new Error(JSON.stringify(msg.error))) : ok(msg.result);
      }
    };
    ws.onopen = () => {
      const send = (method, params = {}) =>
        new Promise((ok, fail) => {
          const n = ++id;
          pending.set(n, { ok, fail });
          ws.send(JSON.stringify({ id: n, method, params }));
        });
      resolve({ ws, evaluate: async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value });
    };
    ws.onerror = reject;
  });
}
const menu = await connect("Quin Pet Menu");
const pet = await connect("Quin Pet");
await menu.evaluate(`
  window.__diag = window.__diag || [];
  const rec = (k) => window.__diag.push(Math.round(performance.now()) + ":" + k);
  if (!window.__diagHooked) { window.__diagHooked = true;
    window.addEventListener("focus", () => rec("focus"));
    window.addEventListener("blur", () => rec("blur"));
    document.addEventListener("visibilitychange", () => rec("vis=" + document.visibilityState));
    document.addEventListener("pointerdown", () => rec("down"));
  }
  rec("hook");
`);
await pet.evaluate(`
  window.__diag = window.__diag || [];
  const rec = (k) => window.__diag.push(Math.round(performance.now()) + ":" + k);
  if (!window.__diagHooked) { window.__diagHooked = true;
    window.addEventListener("contextmenu", () => rec("ctxmenu"));
    window.addEventListener("pointerdown", (e) => rec("down" + e.button));
    window.addEventListener("focus", () => rec("focus"));
    window.addEventListener("blur", () => rec("blur"));
  }
  rec("hook");
`);
const start = Date.now();
const stamp = () => String(Date.now() - start).padStart(5);
const { spawn } = await import("node:child_process");
const runPs = (file) => new Promise((res) => {
  const c = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", file], { stdio: "inherit" });
  c.on("exit", (code) => res(code));
});
const movePs = (x, y, stepMs) => new Promise((res) => {
  const code = `Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class MV{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);}'; $p=[System.Windows.Forms.Cursor]::Position; $sx=$p.X; $sy=$p.Y; for($i=1;$i -le 30;$i++){ [void][MV]::SetCursorPos([int]($sx+((${x}-$sx)*$i/30)),[int]($sy+((${y}-$sy)*$i/30))); Start-Sleep -Milliseconds ${stepMs} }`;
  const ps = spawn("powershell.exe", ["-NoProfile", "-Command", `Add-Type -AssemblyName System.Windows.Forms; ${code}`], { stdio: "inherit" });
  ps.on("exit", res);
});

console.log(`${stamp()} hook 完成`);
await new Promise((r) => setTimeout(r, 300));
console.log(`${stamp()} 右键打开菜单`);
await runPs(".tmp-pet-click.ps1");
await new Promise((r) => setTimeout(r, 1500));
console.log(`${stamp()} 开始把光标移到 (1400, 560)（离开宠物）`);
await movePs(1400, 560, 30);
await new Promise((r) => setTimeout(r, 2500));
console.log(`${stamp()} 光标已远离；再等 1.5s`);
await new Promise((r) => setTimeout(r, 1500));
for (const [name, conn] of [["menu", menu], ["pet", pet]]) {
  const events = await conn.evaluate(`(() => { const out = window.__diag; window.__diag = []; return out; })()`);
  for (const e of events ?? []) console.log(`${stamp()} [${name}] ${e}`);
}
const state = await menu.evaluate(`document.hasFocus() + "|" + document.visibilityState`);
console.log(`${stamp()} [menu] hasFocus|vis = ${state}`);
console.log("DONE");
process.exit(0);
