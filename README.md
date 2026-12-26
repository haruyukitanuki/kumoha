<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark), (max-height: 50px)" srcset="https://raw.githubusercontent.com/haruyukitanuki/kumoha/refs/heads/main/TanudenKumoha-LogoWhite.svg">
  <source media="(prefers-color-scheme: light), (max-height: 50px)" srcset="https://raw.githubusercontent.com/haruyukitanuki/kumoha/refs/heads/main/TanudenKumoha-LogoBlack.svg">
  <img src="https://raw.githubusercontent.com/haruyukitanuki/kumoha/refs/heads/main/TanudenKumoha-LogoBlack.svg" alt="Tanuden Kumoha Logo" width="40%">
</picture>
</p>

<p align="center">This repository contains the official Kumoha client for connecting with the theming engine API on Tanuden console</p>

## Packages

| Package                 | Path             | Description                                                                          |
| ----------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `@tanuden/kumoha`       | `packages/core`  | Wire client, transport seam, snapshot store, Rudolf wrappers, and universal helpers. |
| `@tanuden/kumoha-react` | `packages/react` | React provider, store and hooks                                                      |

## Documentation

- [`@tanuden/kumoha`](./packages/core/README.md)
- [`@tanuden/kumoha-react`](./packages/react/README.md)

## Development

```bash
npm install
npm run build
npm run typecheck
npm run lint:check
npm run format:check
```

`npm run lint` and `npm run format` rewrite files. The `:check` variants do not, so they are safe to run in CI.

## Open Source @ Tanuden

Kumoha is Open Source Software (OSS), licensed under the Mozilla Public License 2.0 (MPL-2.0). You may freely distribute, use and modify code provided to you in repository in accordance with it.

A copy of the license can be found at the root of the repository [here](LICENSE).

## Support

[Tanuden Discord Server](https://go.tanu.ch/tanuden-discord) | [Twitter](https://go.tanu.ch/twitter) | [YouTube](https://go.tanu.ch/tanutube)

> [!IMPORTANT] 
> This repository may contain trademarks or logos owned by Tanukigawa Railway. Unauthorized use is prohibited.

**(c) 2026, Tanukigawa Railway**
