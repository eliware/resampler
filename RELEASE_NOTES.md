# Release Notes

## 27.0.0 — 2026-12-27

### Changed

- Update `@eliware/common` and `@eliware/test` to 27.0.0.

## 26.0.0 — 2026-12-25

### Changed

- Update `@eliware/common` and `@eliware/test` to 26.0.0.
- Use lowercase eliware project names in reader-facing prose.

## 25.0.1 — 2026-12-23

### Changed

- Update `@eliware/common` to 25.0.1 for password and token redaction.

## 25.0.0 — 2026-12-22

### Fixed

- Compact processed PCM buffers when the output stream pauses.

### Changed

- Support Enterprise Linux only.

## 24.0.0 — 2026-12-20

### Changed

- Update `@eliware/common` and `@eliware/test` to 24.0.0.

## 23.0.0 — 2026-12-20

### Changed

- Update `@eliware/common` and `@eliware/test` to 23.0.0.

## 21.0.0 — 2026-12-18

### Changed

- Update `@eliware/common` and `@eliware/test` to 21.0.0.

## 20.1.0 — 2026-12-17

### Changed

- Update `@eliware/common` and `@eliware/test` to 20.1.0.

## 20.0.0 — 2026-12-17

### Changed

- Update `@eliware/common` and `@eliware/test` to 20.0.0.
- Update TypeScript to 7.1.2.

### Fixed

- Reject sample rate ratios outside the finite positive numeric range.

## 19.2.0 — 2026-12-16

### Changed

- Update `@eliware/common` and `@eliware/test` to 19.2.0.
- Scope `glob` and `minimatch` overrides to `@eliware/test`.

### Fixed

- Preserve sample positions when streams split input during large downsampling.

## 19.0.0 — 2026-12-12

### Changed

- Upgrade the logger dependency to `@eliware/common` 19.0.0.
- Update the package description and keywords to match the approved metadata.
- Update the pinned install example to the latest published version, 18.0.0.

## 18.0.0 — 2026-12-11

### Changed

- Upgrade the runtime logger dependency to `@eliware/common` 18.0.0.

## 17.0.0 — 2026-12-04

### Changed

- Set the package version and update `@eliware/test` to 17.0.0.
- Replace `@eliware/log` with `@eliware/common` 17.0.0 and update logger type imports.
- Use default exports for internal source methods.
- Document that the first output needs at least `2 * filterWindow` complete input frames.
- Update the package install example to use the latest published version, 15.1.0.
- Add regression coverage for repeated output pauses.

### Migration

- Install `@eliware/common` to create loggers. Import `createLogger` from `@eliware/common/log`.

## 15.1.0 — 2026-11-05

### Changed

- Updated the package and `@eliware/test` to 15.1.0. Refreshed dependency versions in the lockfile.
- Added TypeScript usage, package contents, release version, and logger event details to the user guides.
- Split PCM frame decoding and filtered sample conversion into focused modules with matching tests.
- Reduced README.md and AGENTS.md to the content required by repository conventions.

### Fixed

- Resumed PCM processing after a downstream reader drained output backpressure.
- Clarified guidance for raw PCM input, output range, and incomplete frames.

## 15.0.1 — 2026-10-26

### Changed

- Updated the package version to 15.0.1.
- Updated `@eliware/log` and `@eliware/test` to 15.0.1.
- Refreshed transitive dependency versions in the lockfile.

## 15.0.0 — 2026-10-21

### Changed

- Updated the package to v15.0.0 and aligned the local specification with eliware test v15.
- Updated `@eliware/log` and `@eliware/test` to v15.0.0 and refreshed the lockfile.
- Updated repository guidance to match eliware test v15 requirements.
- Aligned release guidance with the Operations release handoff.

## 14.0.0 — 2026-10-21

### Added

- Added an optional `logger` API option with structured records from `@eliware/log`.
- Added TypeScript declarations and API guidance for the logger option and its records.
- Added end-user guides for PCM data, stream use, API options, logging, and troubleshooting.

### Changed

- Updated package metadata and dependencies for v14.0.0. Added `@eliware/log` as a runtime dependency.
- Reorganized PCM and resampler helpers with matching tests in focused folders.
- Processed large input in bounded output batches and paused between batches when the readable stream applied backpressure.
- Joined split PCM frames without copying each full input chunk.
- Updated README.md and AGENTS.md to keep only required repository and package guidance.
- Aligned CI and npm publication workflows with the current shared workflows.
- Updated the Knit deployment workflow to use the standard install and test commands.

### Fixed

- Added in-memory sample PCM data to the PCM conversion example. The example writes outputs to a documented directory.
- Included cutoff and filter window values in filter coefficient cache keys.
- Changed the benchmark to import the public package entry point and reject invalid frame, repeat, and chunk counts.
- Corrected API and troubleshooting guidance to describe actual filter output length and stream behavior.

## 12.0.0 — 2026-10-13

### Added

- Added user guides for installation, API options, PCM layout, and common faults.
- Added indexes for guides, examples, and specifications.
- Added CI, npm publish, and Knit deploy workflows.
- Added repository guidance and a local specification.
- Added tests for PCM input, PCM output, stream transforms, and stream flush behavior.

### Changed

- Set the package version and metadata to 12.0.0 and updated the development dependencies.
- Use `@eliware/test` for package validation and require 100% code coverage.
- Moved the public entrypoint and type declarations into `src/`.
- Split PCM input, PCM output, filter, channel, validation, transform, and flush work into focused modules.
- Added matching tests for the focused modules. Kept stream integration tests with the stream module.
- Moved the benchmark and type-check fixture into their current directories.
- Updated the README, benchmark guide, examples, package files, and repository guidance.
- Replaced the Node.js workflow with separate validation and publish workflows.
- Updated the license copyright notice to eliware, 2026.

### Fixed

- Corrected documentation links and added indexes for each content area.
- Corrected PCM output so negative full scale encodes as -32768.
- Formatted maintained files with the shared package rules.
