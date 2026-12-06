# LibreOffice invocation contract

Each document plugin distributes identical copies of `quin_libreoffice.py` and `libreoffice-profile/`. Run `node scripts/check-document-libreoffice.mjs` from the repository root to verify both the file list and the bytes.

```sh
"$(command -v quin-python || command -v python3)" scripts/quin_libreoffice.py check
"$(command -v quin-python || command -v python3)" scripts/quin_libreoffice.py run --timeout 120 -- --convert-to pdf --outdir output input.docx
"$(command -v quin-python || command -v python3)" scripts/quin_libreoffice.py recalc --timeout 120 workbook.xlsx
```

The launcher requires only the Python standard library (3.9+). Every invocation finds `quin-soffice` on `PATH` first, then looks for a system LibreOffice without a version minimum. It never reads an installation record or creates usage markers. The managed entry supplies the resource view and macOS backend environment.

Every probe and operation owns a fresh temporary profile copied from `libreoffice-profile/`. Caller arguments cannot override the profile or the private font directory. Recalculation disables document macros and external-link updates, calculates, saves, and requires its own success receipt. The default user profile and the user macro library are never written. Child Python bytecode writes are disabled so a distributed plugin keeps its signed contents unchanged.

A managed launch failure (including an entry removed after discovery), nonzero exit, timeout or a missing receipt triggers one system attempt after cleanup; user cancellation and invalid caller parameters never retry. The launcher reports the system version and why the managed version was unused: not ready/disabled, or runtime failure. When neither program is usable, a nonempty `QUIN_PREINSTALLED_TOOLS_AVAILABLE` adds the desktop guidance (Help → Preinstalled tools, then wait, enable or install per `setup.md`); otherwise the installation guidance from `env_setup/libreoffice-unmanaged.md` applies, and an installed but unrunnable system program reports its real cause instead of the reinstall guidance. Installation is never automatic here. `temporary_outputs` removes only the caller-owned outputs before each attempt.

```text
find PATH entry → isolated profile → invoke → cleanup
                       failure ──► one isolated system attempt → cleanup
                       cancel  ──► stop children → cleanup → propagate cancellation
```

System symlink invocation paths are preserved; resolved targets are used only for validation and backend discovery. On macOS, native system installations default to the osx backend when available. Explicit caller settings are preserved. Missing-font substitutions prefer the candidate table in `registrymodifications.xcu` while keeping installed originals.

The Python API exposes `environment` and `candidate_paths` for deterministic integration tests; CLI discovery is not configurable. Format CLIs use `run_cli_operation` for awaited SIGTERM cleanup. Windows launcher-first-exit descendant ownership remains limited by taskkill; native Windows acceptance is tracked separately.

The macro module is `Standard.Quin.RecalculateAndSave`, shipped as `Standard/Quin.xba`. Renaming the module requires updating the `.xba` `<script:module script:name>`, the `script.xlb` `<library:element>` entry and `RECALC_MACRO` together, otherwise the macro is never found.
