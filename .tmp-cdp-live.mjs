// 临时诊断 5：实时监听页面事件（console 回传），单次右键观察 8 秒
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
      resolve({
        ws,
        send,
        on: (fn) => listeners.push(fn),
        evaluate: async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value,
      });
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
    if (msg.method === "Runtime.exceptionThrown") console.log(`${stamp()} [${name}] EXC ${JSON.stringify(msg.params)}`);
  });
}

await menu.evaluate(`
  if (!window.__evtHooked) {
    window.__evtHooked = true;
    const log = (k) => console.log("EV", Math.round(performance.now()), k);
    window.addEventListener("focus", () => log("focus"));
    window.addEventListener("blur", () => log("blur"));
    document.addEventListener("visibilitychange", () => log("vis=" + document.visibilityState));
    document.addEventListener("pointerdown", (e) => log("down" + e.button));
    document.addEventListener("pointerup", (e) => log("up" + e.button));
    document.addEventListener("pointerenter", () => log("enter"));
    document.addEventListener("pointerleave", () => log("leave"));
  }
  "menu-hooked"
`);
await pet.evaluate(`
  if (!window.__evtHooked) {
    window.__evtHooked = true;
    const log = (k) => console.log("EV", Math.round(performance.now()), k);
    window.addEventListener("focus", () => log("focus"));
    window.addEventListener("blur", () => log("blur"));
    window.addEventListener("contextmenu", () => log("ctxmenu"));
    document.addEventListener("pointerdown", (e) => log("down" + e.button));
    document.addEventListener("visibilitychange", () => log("vis=" + document.visibilityState));
  }
  "pet-hooked"
`);

const { spawn } = await import("node:child_process");
const run = (args) => new Promise((res) => {
  const c = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", ...args], { stdio: "inherit" });
  c.on("exit", res);
});

const poll = async (label) => {
  const m = await menu.evaluate(`document.hasFocus() + "|" + document.visibilityState`);
  const p = await pet.evaluate(`document.hasFocus() + "|" + document.visibilityState`);
  console.log(`${stamp()} ${label} menu=${m} pet=${p}`);
};

console.log(`${stamp()} 开始；当前状态`);
await poll("初始");
await run(["-File", ".tmp-pet-click.ps1"]);
console.log(`${stamp()} 点击脚本结束`);
for (let i = 0; i < 16; i++) {
  await new Promise((r) => setTimeout(r, 500));
  await poll(`t+${(i + 1) * 500}ms`);
}
console.log("DONE");
process.exit(0);
