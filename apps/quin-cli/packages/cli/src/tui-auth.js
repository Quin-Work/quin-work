import { loadBootstrapModule } from "./bootstrap-loader.js";
import { loadCliDotenv } from "./env.js";
export async function loginForTui(deps, options) {
    const env = deps.env ?? process.env;
    const workingDirectory = (deps.cwd ?? process.cwd)();
    const dotenvResult = (deps.loadDotenv ?? loadCliDotenv)({
        cwd: workingDirectory,
        env,
    });
    if (dotenvResult.error) {
        throw new Error(`Failed to load environment file: ${dotenvResult.path}`, {
            cause: dotenvResult.error,
        });
    }
    const login = deps.loginQuinCli ?? (await loadBootstrapModule()).loginQuinCli;
    return await login({
        abortSignal: options?.abortSignal,
        env,
        onAuthorizeUrl: options?.onAuthorizeUrl,
    });
}
export async function loginBigmodelForTui(deps, options) {
    const env = deps.env ?? process.env;
    const workingDirectory = (deps.cwd ?? process.cwd)();
    const dotenvResult = (deps.loadDotenv ?? loadCliDotenv)({
        cwd: workingDirectory,
        env,
    });
    if (dotenvResult.error) {
        throw new Error(`Failed to load environment file: ${dotenvResult.path}`, {
            cause: dotenvResult.error,
        });
    }
    const login = deps.loginBigmodelCodingPlan ?? (await loadBootstrapModule()).loginBigmodelCodingPlan;
    return await login({
        abortSignal: options?.abortSignal,
        env,
        onAuthorizeUrl: options?.onAuthorizeUrl,
    });
}
export async function logoutForTui(deps) {
    const env = deps.env ?? process.env;
    const workingDirectory = (deps.cwd ?? process.cwd)();
    const dotenvResult = (deps.loadDotenv ?? loadCliDotenv)({
        cwd: workingDirectory,
        env,
    });
    if (dotenvResult.error) {
        throw new Error(`Failed to load environment file: ${dotenvResult.path}`, {
            cause: dotenvResult.error,
        });
    }
    const logout = deps.logoutQuinCli ?? (await loadBootstrapModule()).logoutQuinCli;
    return await logout({ env });
}
