import type { ComputerUseRuntime } from "@quin/cua";
import type { Logger } from "@quin/contracts";
import type { NodeReplCallLedger } from "./call-ledger/contract.js";
export interface NodeReplCuaBroker {
    /** 只有地址；token 每次调用由账本签发（调用账本「账本与 token」）。 */
    connection: {
        socketPath: string;
    };
    ready: Promise<void>;
    close(): Promise<void>;
}
export declare function createNodeReplCuaBroker(input: {
    runtime: ComputerUseRuntime;
    ledger: NodeReplCallLedger;
    logger?: Logger;
    platform?: NodeJS.Platform | string;
}): NodeReplCuaBroker;
//# sourceMappingURL=cua-broker.d.ts.map