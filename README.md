# [![eliware.org](https://eliware.org/logos/brand.png)](https://discord.gg/M6aTR9eTwN)

## @eliware/resampler [![npm](https://img.shields.io/npm/v/@eliware/resampler)](https://www.npmjs.com/package/@eliware/resampler) [![License](https://img.shields.io/github/license/eliware/resampler)](https://github.com/eliware/resampler/blob/main/LICENSE) [![CI](https://github.com/eliware/resampler/actions/workflows/ci.yaml/badge.svg)](https://github.com/eliware/resampler/actions/workflows/ci.yaml)

A pure JavaScript, high-quality PCM audio resampler for Node.js. Converts s16le PCM between arbitrary sample rates and channel layouts (mono/stereo) with windowed-sinc filtering.

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
- [Usage](#usage)
- [Development](#development)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [API](#api)
- [Packaging](#packaging)
- [Examples](#examples)
- [Support](#support)
- [Links](#links)
- [License](#license)

## Features

Resample signed 16-bit little-endian PCM data. Change the sample rate, channel layout, and output level.

## Requirements

Use Node.js 26 or later. Supply raw signed 16-bit little-endian PCM data without a file header.

## Setup

Run `npm install @eliware/resampler` in your Node.js project.

## Usage

Create a `Resampler` stream and pass PCM data through it. Read the [user guides](docs/README.md) and [release notes](RELEASE_NOTES.md).

## Development

Read [AGENTS.md](AGENTS.md) before you change repository files. See the [specifications index](specs/README.md) for repository requirements.

## Testing

Run `npm test` for aggregate validation.

## Troubleshooting

Read the [troubleshooting guide](docs/troubleshooting.md) for input, output, and setup problems.

## Security

Keep credentials and private data out of Git and logger metadata.

## API

Read the [API guide](docs/api.md) for options, channel mapping, logging, and stream behavior.

## Packaging

The npm package includes `src/`, `docs/`, `examples/`, and `specs/`. It also includes `README.md`, `AGENTS.md`, `LICENSE`, and `RELEASE_NOTES.md`.

## Examples

Read [example guidance](examples/README.md) for conversion and benchmark commands.

## Support

For help, questions, or to chat with the author and community, visit:

[![Discord](https://eliware.org/logos/discord_96.png)](https://discord.gg/M6aTR9eTwN)[![eliware.org](https://eliware.org/logos/eliware_96.png)](https://discord.gg/M6aTR9eTwN)

**[eliware.org on Discord](https://discord.gg/M6aTR9eTwN)**

## Links

- [Home Page](https://eliware.org)
- [GitHub Org](https://github.com/eliware)
- [GitHub Repo](https://github.com/eliware/resampler)
- [Bug Reports](https://github.com/eliware/resampler/issues)
- [npm](https://www.npmjs.com/package/@eliware/resampler)
- [Discord](https://discord.gg/M6aTR9eTwN)

## License

[MIT © Eliware](LICENSE)
