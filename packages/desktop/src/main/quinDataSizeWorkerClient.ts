import { Worker } from "node:worker_threads";

import {
  isQuinDataSizeScanResult,
  type QuinDataSizeScanRequest,
  type QuinDataSizeScanResult,
} from "./quinDataSizeScanner.js";

export function scanQuinDataDirectoryInWorker(
  request: QuinDataSizeScanRequest,
  signal: AbortSignal,
): Promise<QuinDataSizeScanResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./quinDataSizeWorker.js", import.meta.url), {
      workerData: request,
    });
    let settled = false;

    const finish = (run: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      signal.removeEventListener("abort", abort);
      run();
    };
    const abort = () => {
      void worker.terminate();
      finish(() => reject(new DOMException("Quin data size scan aborted", "AbortError")));
    };

    worker.once("message", (message: unknown) => {
      const response = message as { ok?: unknown; result?: unknown; error?: unknown };
      if (response.ok === true && isQuinDataSizeScanResult(response.result)) {
        finish(() => resolve(response.result as QuinDataSizeScanResult));
        return;
      }
      finish(() =>
        reject(
          new Error(
            response.ok === false && typeof response.error === "string"
              ? response.error
              : "Invalid Quin data size worker response",
          ),
        ),
      );
    });
    worker.once("error", (error) => finish(() => reject(error)));
    worker.once("exit", (code) => {
      if (code !== 0) {
        finish(() => reject(new Error(`Quin data size worker exited with code ${code}`)));
      }
    });
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
      return;
    }
    worker.unref();
  });
}
