# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- BedJet device (power, mode, target temperature, fan speed, air temperature, time left), controlled locally over Bluetooth through a link abstraction.
- Scene triggers `mode_changed` and `connection_lost`, scene actions `set_mode`, `run_preset` and `refresh_status`, and the `bedjet_status` dashboard widget.
- Manifest texts in English, French, German and Spanish, documentation in the four languages, and a BedJet cover.

### Changed

- `@gladysassistant/integration-sdk` checked against the latest release (0.16.1, already current).

### Removed

- The demo devices, weather driver, widget and scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-bedjet/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-bedjet/releases/tag/v1.1.0
