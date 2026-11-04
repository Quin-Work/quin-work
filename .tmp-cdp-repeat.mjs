// 临时诊断 3：连续右键（菜单已可见时再右键）观察菜单焦点/可见性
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
for (const [conn, extra] of [
  [menu, `window.addEventListener("blur", () => rec("blur")); window.addEventListener("focus", () => rec("focus")); document.addEventListener("visibilitychange", () => rec("vis=" + document.visibilityState)); document.addEventListener("pointerdown", () => rec("down"));`],
  [pet, `window.addEventListener("contextmenu", () => rec("ctxmenu")); window.addEventListener("pointerdown", (e) => rec("down" + e.button)); window.addEventListener("blur", () => rec("blur"));`],
]) {
  await conn.evaluate(`
    window.__diag = window.__diag || [];
    const rec = (k) => window.__diag.push(Math.round(performance.now()) + ":" + k);
    if (!window.__diagHooked) { window.__diagHooked = true; ${extra} }
    rec("hook");
  `);
}
const start = Date.now();
const stamp = () => String(Date.now() - start).padStart(5);
const { spawn } = await import("node:child_process");
const click = () => new Promise((res) => {
  const c = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ".tmp-pet-click.ps1"], { stdio: "inherit" });
  c.on("exit", res);
});
const dump = async () => {
  for (const [name, conn] of [["menu", menu], ["pet", pet]]) {
    const events = await conn.evaluate(`(() => { const out = window.__diag; window.__diag = []; return out; })()`);
    for (const e of events ?? []) console.log(`${stamp()} [${name}] ${e}`);
  }
  console.log(`${stamp()} [menu] state = ${await menu.evaluate(`document.hasFocus() + "|" + document.visibilityState`)}`);
};

// 确保当前菜单已隐藏
await new Promise((r) => setTimeout(r, 800));
console.log(`${stamp()} 第一次右键`);
await click();
await new Promise((r) => setTimeout(r, 1200));
await dump();
console.log(`${stamp()} 第二次右键（菜单应已可见）`);
await click();
await new Promise((r) => setTimeout(r, 1200));
await dump();
console.log(`${stamp()} 第三次右键`);
await click();
await new Promise((r) => setTimeout(r, 1200));
await dump();
console.log("DONE");
process.exit(0);
