import assert from "node:assert/strict";
import test from "node:test";
import { VSBuffer } from "../src/buffer.js";
import { ChannelServer } from "../src/channelServer.js";
import type { IChannel, IServerChannel } from "../src/channels.shared.js";
import { Emitter, Event } from "../src/foundation.js";
import { IPCClient } from "../src/ipc.js";
import { type ISocket, SocketProtocol } from "../src/protocol.js";
import {
  createURITransformer,
  ManagedRemoteConnection,
  RemoteAgentConnection,
  RemoteAuthorityResolverService,
  RemoteConnectionType,
  RemoteSocketFactoryService,
  WebSocketRemoteConnection,
  type ResolvedAuthority,
  type SimpleURI,
} from "../src/remote.js";

/**
 * remote.ts 的可观察契约：authority → resolver → socket 工厂 → PersistentProtocol → IPCClient。
 *
 * 这一层的输入是「authority 字符串 + 已注册的 resolver/工厂」，输出是「一条能跑 RPC 的连接」，
 * 所以断言分三段：
 * - 查找与错误：authority 的类型前缀怎么切、未注册时抛什么、注册注销是否立即生效；
 * - URI 转换：客户端与服务端两个方向各自只认自己的 scheme/authority，其余原样透传；
 * - 连接生命周期：connect() 是否真把四个抽象串起来（用内存 socket 对做一次真实 RPC 验证）、
 *   掉线后是否先报 reconnecting 再自动重连、重连是否复用同一份已解析地址。
 *
 * socket 用最小替身（内存双工 + Emitter）；分帧、ACK、重放、Channel RPC 全部走真实实现。
 */

/** 内存双工 socket：write 直接送到对端 onData，drop() 只发 onClose 以模拟链路掉线。 */
class MemorySocket implements ISocket {
  private readonly dataEmitter = new Emitter<VSBuffer>();
  readonly onData = this.dataEmitter.event;
  private readonly closeEmitter = new Emitter<void>();
  readonly onClose = this.closeEmitter.event;
  private readonly endEmitter = new Emitter<void>();
  readonly onEnd = this.endEmitter.event;
  private peer: MemorySocket | undefined;

  static pair(): [MemorySocket, MemorySocket] {
    const left = new MemorySocket();
    const right = new MemorySocket();
    left.peer = right;
    right.peer = left;
    return [left, right];
  }

  drop(): void {
    this.closeEmitter.fire();
  }

  write(buffer: VSBuffer): void {
    this.peer?.dataEmitter.fire(buffer);
  }

  end(): void {
    this.endEmitter.fire();
  }

  drain(): Promise<void> {
    return Promise.resolve();
  }

  dispose(): void {
    this.dataEmitter.dispose();
    this.closeEmitter.dispose();
    this.endEmitter.dispose();
  }
}

interface RemoteHarnessOptions {
  /** 解析结果里的 connectionToken；不传表示服务端没下发 token。 */
  connectionToken?: string;
}

interface RemoteHarness {
  connection: RemoteAgentConnection;
  /** onDidStateChange 依次收到的状态，用于断言事件顺序。 */
  states: string[];
  /** resolver 收到的 authority 原串。 */
  resolvedAuthorities: string[];
  /** socket 工厂收到的连接参数。 */
  factoryArgs: { connectTo: string; path: string; query: string }[];
  /** 在最新的那条服务端 socket 上起 ChannelServer，模拟远端主机。 */
  attachPeerChannel(channelName: string, channel: IServerChannel<string>): void;
  /** 让客户端当前 socket 掉线。 */
  dropClientSocket(): void;
  dispose(): void;
}

/** 装一套完整的 remote 基础设施：ssh resolver + WebSocket 工厂 + 内存 socket 对。 */
function createRemoteHarness(options: RemoteHarnessOptions = {}): RemoteHarness {
  const states: string[] = [];
  const resolvedAuthorities: string[] = [];
  const factoryArgs: { connectTo: string; path: string; query: string }[] = [];
  const clientSockets: MemorySocket[] = [];
  const serverSockets: MemorySocket[] = [];
  const peers: ChannelServer<string>[] = [];

  const resolvers = new RemoteAuthorityResolverService();
  resolvers.registerResolver("ssh", {
    resolve(authority: string): Promise<ResolvedAuthority> {
      resolvedAuthorities.push(authority);
      return Promise.resolve({
        authority,
        connectTo: new WebSocketRemoteConnection("127.0.0.1", 4242),
        connectionToken: options.connectionToken,
      });
    },
  });

  const factories = new RemoteSocketFactoryService();
  factories.register(RemoteConnectionType.WebSocket, {
    supports: () => true,
    connect: (connectTo, path, query) => {
      factoryArgs.push({ connectTo: String(connectTo), path, query });
      const [clientSocket, serverSocket] = MemorySocket.pair();
      clientSockets.push(clientSocket);
      serverSockets.push(serverSocket);
      return Promise.resolve(clientSocket);
    },
  });

  const connection = new RemoteAgentConnection("ssh+box", resolvers, factories);
  const subscription = connection.onDidStateChange((state) => states.push(state.type));

  return {
    connection,
    states,
    resolvedAuthorities,
    factoryArgs,
    attachPeerChannel(channelName, channel) {
      const peer = new ChannelServer(
        new SocketProtocol(serverSockets[serverSockets.length - 1]),
        "remote-peer",
      );
      peer.registerChannel(channelName, channel);
      peers.push(peer);
    },
    dropClientSocket() {
      clientSockets[clientSockets.length - 1].drop();
    },
    dispose() {
      subscription.dispose();
      connection.dispose();
      for (const peer of peers) peer.dispose();
      for (const socket of [...clientSockets, ...serverSockets]) socket.dispose();
    },
  };
}

/** 远端主机上的回声 channel：把命令与参数原样回传，用来证明 RPC 真的走通了。 */
const echoChannel: IServerChannel<string> = {
  call<T>(_ctx: string, command: string, arg?: unknown): Promise<T> {
    return Promise.resolve({ command, arg } as unknown as T);
  },
  listen() {
    return Event.None;
  },
};

test("连接对象用类型标记区分直连与托管，toString 直接进错误信息", () => {
  const direct = new WebSocketRemoteConnection("192.168.1.100", 8080);
  assert.equal(direct.type, RemoteConnectionType.WebSocket);
  assert.equal(direct.host, "192.168.1.100");
  assert.equal(direct.port, 8080);
  assert.equal(direct.toString(), "WebSocket(192.168.1.100:8080)");

  const managed = new ManagedRemoteConnection(7);
  assert.equal(managed.type, RemoteConnectionType.Managed);
  assert.equal(managed.id, 7);
  assert.equal(managed.toString(), "Managed(7)");

  // 工厂表按 type 分桶，两个标记必须互不相等。
  assert.notEqual(RemoteConnectionType.WebSocket, RemoteConnectionType.Managed);
});

test("resolveAuthority 取第一个加号前的类型前缀找 resolver，并把完整 authority 交给它", async () => {
  const service = new RemoteAuthorityResolverService();
  const received: string[] = [];
  service.registerResolver("ssh", {
    resolve(authority: string): Promise<ResolvedAuthority> {
      received.push(authority);
      return Promise.resolve({
        authority,
        connectTo: new ManagedRemoteConnection(3),
        connectionToken: "tok-1",
      });
    },
  });

  const resolved = await service.resolveAuthority("ssh+myserver");
  assert.deepEqual(received, ["ssh+myserver"]);
  assert.equal(resolved.authority, "ssh+myserver");
  assert.equal(resolved.connectionToken, "tok-1");

  // 只有第一个加号参与分型：ssh+a+b+c 仍然归 ssh。
  await service.resolveAuthority("ssh+a+b+c");
  // 没有加号时整串就是类型；带尾随加号时前缀仍是类型。
  await service.resolveAuthority("ssh");
  await service.resolveAuthority("ssh+");
  assert.deepEqual(received, ["ssh+myserver", "ssh+a+b+c", "ssh", "ssh+"]);
});

test("同一类型重复注册时后注册的 resolver 生效", async () => {
  const service = new RemoteAuthorityResolverService();
  service.registerResolver("ssh", {
    resolve(authority: string): Promise<ResolvedAuthority> {
      return Promise.resolve({
        authority,
        connectTo: new ManagedRemoteConnection(1),
        connectionToken: "first",
      });
    },
  });
  service.registerResolver("ssh", {
    resolve(authority: string): Promise<ResolvedAuthority> {
      return Promise.resolve({
        authority,
        connectTo: new ManagedRemoteConnection(2),
        connectionToken: "second",
      });
    },
  });

  const resolved = await service.resolveAuthority("ssh+box");
  assert.equal(resolved.connectionToken, "second");
  assert.equal(resolved.connectTo.toString(), "Managed(2)");
});

test("未注册类型的 authority 解析失败，而注销后原本可用的类型立即失效", async () => {
  const service = new RemoteAuthorityResolverService();
  const disposable = service.registerResolver("ssh", {
    resolve(authority: string): Promise<ResolvedAuthority> {
      return Promise.resolve({
        authority,
        connectTo: new WebSocketRemoteConnection("192.168.1.100", 8080),
        connectionToken: undefined,
      });
    },
  });

  // 基准：同结构的合法输入（已注册类型）必须能解析通过。
  assert.equal((await service.resolveAuthority("ssh+box")).authority, "ssh+box");

  await assert.rejects(() => service.resolveAuthority("wsl+Ubuntu"), {
    name: "Error",
    message: "No resolver registered for remote type: wsl",
  });

  disposable.dispose();
  await assert.rejects(() => service.resolveAuthority("ssh+box"), {
    message: "No resolver registered for remote type: ssh",
  });
  assert.doesNotThrow(() => disposable.dispose());
});

test("socket 工厂按类型键分桶，按 supports 顺序挑选，并把连接参数原样转交", async () => {
  const service = new RemoteSocketFactoryService();
  const consulted: string[] = [];
  const connected: string[] = [];
  const forwarded: { connectTo: string; path: string; query: string }[] = [];
  const clientSocket = new MemorySocket();

  service.register(RemoteConnectionType.WebSocket, {
    supports: () => {
      consulted.push("declining");
      return false;
    },
    connect: () => {
      connected.push("declining");
      return Promise.reject(new Error("supports 为 false 的工厂不应被 connect"));
    },
  });
  service.register(RemoteConnectionType.WebSocket, {
    supports: () => {
      consulted.push("accepting");
      return true;
    },
    connect: (connectTo, path, query) => {
      connected.push("accepting");
      forwarded.push({ connectTo: String(connectTo), path, query });
      return Promise.resolve(clientSocket);
    },
  });
  service.register(RemoteConnectionType.Managed, {
    supports: () => {
      consulted.push("managed");
      return true;
    },
    connect: () => {
      connected.push("managed");
      return Promise.reject(new Error("托管工厂不应参与 WebSocket 连接"));
    },
  });

  const socket = await service.connect(
    new WebSocketRemoteConnection("10.0.0.1", 1234),
    "/",
    "token=abc",
  );
  assert.equal(socket, clientSocket);
  // 命中即停：只按注册顺序问 supports，declining 的 connect 从不被调用，托管工厂完全不参与。
  assert.deepEqual(consulted, ["declining", "accepting"]);
  assert.deepEqual(connected, ["accepting"]);
  assert.deepEqual(forwarded, [
    { connectTo: "WebSocket(10.0.0.1:1234)", path: "/", query: "token=abc" },
  ]);

  // 负例：同一类型下的工厂都不 supports 时，报错信息里带的是连接对象的 toString。
  const declining = new RemoteSocketFactoryService();
  declining.register(RemoteConnectionType.Managed, {
    supports: () => false,
    connect: () => {
      connected.push("declining-managed");
      return Promise.resolve(new MemorySocket());
    },
  });
  await assert.rejects(() => declining.connect(new ManagedRemoteConnection(9), "/", ""), {
    message: "No socket factory found for Managed(9)",
  });
  assert.deepEqual(connected, ["accepting"]);
});

test("注销一个工厂后由后续 supports 的工厂接管，未注册的类型不被别的类型工厂兜底", async () => {
  const service = new RemoteSocketFactoryService();
  const picked: string[] = [];
  const makeFactory = (name: string) => ({
    supports: () => true,
    connect: () => {
      picked.push(name);
      return Promise.resolve(new MemorySocket());
    },
  });
  const first = service.register(RemoteConnectionType.WebSocket, makeFactory("first"));
  service.register(RemoteConnectionType.WebSocket, makeFactory("second"));

  // 基准：多个 supports 的工厂时，注册顺序在前的先被选中。
  await service.connect(new WebSocketRemoteConnection("h", 1), "/", "");
  await service.connect(new WebSocketRemoteConnection("h", 1), "/", "");
  assert.deepEqual(picked, ["first", "first"]);

  first.dispose();
  await service.connect(new WebSocketRemoteConnection("h", 1), "/", "");
  assert.deepEqual(picked, ["first", "first", "second"]);

  // 负例：类型键隔离——只有托管工厂时，WebSocket 连接仍无工厂可用（基线是同服务上的托管连接能连上）。
  const managedOnly = new RemoteSocketFactoryService();
  managedOnly.register(RemoteConnectionType.Managed, {
    supports: () => true,
    connect: () => Promise.resolve(new MemorySocket()),
  });
  assert.ok(await managedOnly.connect(new ManagedRemoteConnection(1), "/", ""));
  await assert.rejects(() => managedOnly.connect(new WebSocketRemoteConnection("h", 2), "/", ""), {
    message: "No socket factory found for WebSocket(h:2)",
  });
});

test("transformIncoming 只把本 authority 的 vscode-remote 映射为 file，file 映射为 vscode-local", () => {
  const transform = createURITransformer("ssh+myserver");

  assert.deepEqual(
    transform.transformIncoming({
      scheme: "vscode-remote",
      authority: "ssh+myserver",
      path: "/home/user/main.ts",
    }),
    { scheme: "file", authority: "", path: "/home/user/main.ts" },
  );
  assert.deepEqual(
    transform.transformIncoming({ scheme: "file", authority: "", path: "/local/main.ts" }),
    { scheme: "vscode-local", authority: "", path: "/local/main.ts" },
  );

  // 负例：authority 不匹配或 scheme 不在职责范围内时一律原样透传。
  const otherAuthority: SimpleURI = {
    scheme: "vscode-remote",
    authority: "ssh+other",
    path: "/home/user/main.ts",
  };
  assert.deepEqual(transform.transformIncoming(otherAuthority), otherAuthority);
  const alreadyLocal: SimpleURI = { scheme: "vscode-local", authority: "", path: "/local/main.ts" };
  assert.deepEqual(transform.transformIncoming(alreadyLocal), alreadyLocal);
  const untracked: SimpleURI = { scheme: "http", authority: "example.com", path: "/a.txt" };
  assert.deepEqual(transform.transformIncoming(untracked), untracked);
});

test("transformOutgoing 把 file 标回本 authority，vscode-local 还原为本地 file", () => {
  const transform = createURITransformer("ssh+myserver");

  assert.deepEqual(
    transform.transformOutgoing({ scheme: "file", authority: "", path: "/srv/app/main.ts" }),
    { scheme: "vscode-remote", authority: "ssh+myserver", path: "/srv/app/main.ts" },
  );
  assert.deepEqual(
    transform.transformOutgoing({ scheme: "vscode-local", authority: "", path: "/local/a.txt" }),
    { scheme: "file", authority: "", path: "/local/a.txt" },
  );

  // 负例：远端 scheme 与无关 scheme 都不在服务端出口的职责范围内，原样透传。
  const remote: SimpleURI = {
    scheme: "vscode-remote",
    authority: "ssh+myserver",
    path: "/srv/app/main.ts",
  };
  assert.deepEqual(transform.transformOutgoing(remote), remote);
  const untracked: SimpleURI = { scheme: "https", authority: "example.com", path: "/a.txt" };
  assert.deepEqual(transform.transformOutgoing(untracked), untracked);
});

test("vscode-remote 与 file 两个方向的转换互为逆运算", () => {
  const transform = createURITransformer("ssh+box");
  const clientURI: SimpleURI = {
    scheme: "vscode-remote",
    authority: "ssh+box",
    path: "/srv/app/main.ts",
  };
  const serverURI: SimpleURI = { scheme: "file", authority: "", path: "/srv/app/main.ts" };

  assert.deepEqual(transform.transformOutgoing(transform.transformIncoming(clientURI)), clientURI);
  assert.deepEqual(transform.transformIncoming(transform.transformOutgoing(serverURI)), serverURI);
});

test(
  "connect 串起 resolver、socket 工厂、PersistentProtocol 与 IPCClient 并能完成一次真实 RPC",
  { timeout: 10_000 },
  async () => {
    const harness = createRemoteHarness({ connectionToken: "tok-e2e" });
    try {
      const client = await harness.connection.connect();

      assert.ok(client instanceof IPCClient);
      assert.deepEqual(harness.states, ["connected"]);
      assert.deepEqual(harness.factoryArgs, [
        { connectTo: "WebSocket(127.0.0.1:4242)", path: "/", query: "token=tok-e2e" },
      ]);

      // 远端主机用同一套分帧协议起 ChannelServer，验证返回的 client 真的能调到对面。
      harness.attachPeerChannel("remoteEcho", echoChannel);
      const result = await client
        .getChannel<IChannel>("remoteEcho")
        .call<{ command: string; arg: unknown }>("ping", { n: 1 });
      assert.deepEqual(result, { command: "ping", arg: { n: 1 } });
    } finally {
      harness.dispose();
    }
  },
);

test("服务端未下发 token 时不会拼出 token 查询串", { timeout: 10_000 }, async () => {
  const withToken = createRemoteHarness({ connectionToken: "tok-e2e" });
  const withoutToken = createRemoteHarness();
  try {
    await withToken.connection.connect();
    assert.deepEqual(withToken.factoryArgs, [
      { connectTo: "WebSocket(127.0.0.1:4242)", path: "/", query: "token=tok-e2e" },
    ]);

    await withoutToken.connection.connect();
    assert.deepEqual(withoutToken.factoryArgs, [
      { connectTo: "WebSocket(127.0.0.1:4242)", path: "/", query: "" },
    ]);
  } finally {
    withToken.dispose();
    withoutToken.dispose();
  }
});

test(
  "socket 掉线先报 reconnecting，重连成功后恢复 connected，且重连不重新解析 authority",
  { timeout: 10_000 },
  async () => {
    const harness = createRemoteHarness({ connectionToken: "tok-e2e" });
    try {
      const client = await harness.connection.connect();
      assert.deepEqual(harness.states, ["connected"]);

      const reconnected = Event.toPromise(
        Event.filter(harness.connection.onDidStateChange, (state) => state.type === "connected"),
      );
      harness.dropClientSocket();
      assert.deepEqual(harness.states, ["connected", "reconnecting"]);

      await reconnected;
      assert.deepEqual(harness.states, ["connected", "reconnecting", "connected"]);
      assert.deepEqual(harness.resolvedAuthorities, ["ssh+box"]);
      assert.deepEqual(harness.factoryArgs, [
        { connectTo: "WebSocket(127.0.0.1:4242)", path: "/", query: "token=tok-e2e" },
        { connectTo: "WebSocket(127.0.0.1:4242)", path: "/", query: "token=tok-e2e" },
      ]);

      // 换过 socket 之后，同一个 client 仍能通过新链路完成 RPC。
      harness.attachPeerChannel("remoteEcho", echoChannel);
      const result = await client
        .getChannel<IChannel>("remoteEcho")
        .call<{ command: string; arg: unknown }>("ping", "after-reconnect");
      assert.deepEqual(result, { command: "ping", arg: "after-reconnect" });
    } finally {
      harness.dispose();
    }
  },
);

test(
  "connect 在解析、选工厂或建连失败时抛错，且不发出任何状态事件",
  { timeout: 10_000 },
  async () => {
    // 基准：同一套结构在 resolver 与工厂齐备时既能连上，也会发出 connected。
    const baseline = createRemoteHarness();
    try {
      await baseline.connection.connect();
      assert.deepEqual(baseline.states, ["connected"]);
    } finally {
      baseline.dispose();
    }

    // 没有对应类型的 resolver：解析阶段就抛错。
    const unresolvedStates: string[] = [];
    const unresolved = new RemoteAgentConnection(
      "ssh+nowhere",
      new RemoteAuthorityResolverService(),
      new RemoteSocketFactoryService(),
    );
    unresolved.onDidStateChange((state) => unresolvedStates.push(state.type));
    await assert.rejects(() => unresolved.connect(), {
      message: "No resolver registered for remote type: ssh",
    });
    assert.deepEqual(unresolvedStates, []);
    assert.doesNotThrow(() => unresolved.dispose());

    // 有 resolver 但没有 supports 的工厂：选工厂阶段抛错，且没有工厂的 connect 被调用。
    const factoryStates: string[] = [];
    let factoryCalls = 0;
    const resolvers = new RemoteAuthorityResolverService();
    resolvers.registerResolver("ssh", {
      resolve(authority: string): Promise<ResolvedAuthority> {
        return Promise.resolve({
          authority,
          connectTo: new WebSocketRemoteConnection("10.1.2.3", 99),
          connectionToken: undefined,
        });
      },
    });
    const factories = new RemoteSocketFactoryService();
    factories.register(RemoteConnectionType.WebSocket, {
      supports: () => false,
      connect: () => {
        factoryCalls += 1;
        return Promise.resolve(new MemorySocket());
      },
    });
    const unmatched = new RemoteAgentConnection("ssh+box", resolvers, factories);
    unmatched.onDidStateChange((state) => factoryStates.push(state.type));
    await assert.rejects(() => unmatched.connect(), {
      message: "No socket factory found for WebSocket(10.1.2.3:99)",
    });
    assert.deepEqual(factoryStates, []);
    assert.equal(factoryCalls, 0);
    assert.doesNotThrow(() => unmatched.dispose());

    // 建连阶段抛错：错误原样上抛，且不会顺延到下一个 supports 的工厂。
    const refusedStates: string[] = [];
    const refusedFactories = new RemoteSocketFactoryService();
    refusedFactories.register(RemoteConnectionType.WebSocket, {
      supports: () => true,
      connect: () => Promise.reject(new Error("socket refused")),
    });
    let fallbackCalls = 0;
    refusedFactories.register(RemoteConnectionType.WebSocket, {
      supports: () => true,
      connect: () => {
        fallbackCalls += 1;
        return Promise.resolve(new MemorySocket());
      },
    });
    const refused = new RemoteAgentConnection("ssh+box", resolvers, refusedFactories);
    refused.onDidStateChange((state) => refusedStates.push(state.type));
    await assert.rejects(() => refused.connect(), { message: "socket refused" });
    assert.deepEqual(refusedStates, []);
    assert.equal(fallbackCalls, 0);
    assert.doesNotThrow(() => refused.dispose());
  },
);
