let bootstrapModulePromise;
export const loadBootstrapModule = () => {
    bootstrapModulePromise ??= import("@quin/bootstrap");
    return bootstrapModulePromise;
};
