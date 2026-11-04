// 临时诊断：通过 CDP 观察宠物/菜单渲染页的 focus/blur/visibility 事件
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
      resolve({
        ws,
        evaluate: async (expression) => {
          const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
          return r.result?.value;
        },
      });
    };
    ws.onerror = reject;
  });
}

const menu = await connect("Quin Pet Menu");
const pet = await connect("Quin Pet");

await menu.evaluate(`
  window.__diag = window.__diag || [];
  const rec = (k) => window.__diag.push(Math.round(performance.now()) + ":" + k);
  if (!window.__diagHooked) {
    window.__diagHooked = true;
    window.addEventListener("focus", () => rec("focus"));
    window.addEventListener("blur", () => rec("blur"));
    document.addEventListener("visibilitychange", () => rec("vis=" + document.visibilityState));
    window.addEventListener("keydown", (e) => rec("key=" + e.key));
    document.addEventListener("pointerdown", () => rec("down"));
  }
  rec("hook;hasFocus=" + document.hasFocus() + ";vis=" + document.visibilityState);
`);
await pet.evaluate(`
  window.__diag = window.__diag || [];
  const rec = (k) => window.__diag.push(Math.round(performance.now()) + ":" + k);
  if (!window.__diagHooked) {
    window.__diagHooked = true;
    window.addEventListener("contextmenu", () => rec("ctxmenu"));
    window.addEventListener("pointerdown", (e) => rec("down" + e.button));
    window.addEventListener("focus", () => rec("focus"));
    window.addEventListener("blur", () => rec("blur"));
    document.addEventListener("visibilitychange", () => rec("vis=" + document.visibilityState));
  }
  rec("hook");
`);

const start = Date.now();
const stamp = () => String(Date.now() - start).padStart(5);
console.log(`${stamp()} 开始监听；1.2s 后模拟一次右键`);

let clicked = false;
const timer = setTimeout(async () => {
  clicked = true;
  const { spawn } = await import("node:child_process");
  const child = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ".tmp-pet-click.ps1"], { stdio: "inherit" });
  child.on("exit", (code) => console.log(`${stamp()} 点击脚本退出 code=${code}`));
}, 1200);

const seen = { menu: 0, pet: 0 };
for (let i = 0; i < 80; i++) {
  await new Promise((r) => setTimeout(r, 100));
  for (const [name, conn] of [["menu", menu], ["pet", pet]]) {
    const events = await conn.evaluate(`
      (() => { const out = window.__diag; window.__diag = []; return out; })()
    `);
    for (const e of events ?? []) console.log(`${stamp()} [${name}] ${e}`);
  }
  if (i % 10 === 9) {
    const m = await menu.evaluate(`document.hasFocus() + "|" + document.visibilityState`);
    console.log(`${stamp()} [menu] hasFocus|vis = ${m}`);
  }
}
clearTimeout(timer);
console.log(`${stamp()} DONE clicked=${clicked}`);
menu.ws.close();
pet.ws.close();
process.exit(0);
