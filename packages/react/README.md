<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark), (max-height: 50px)" srcset="https://raw.githubusercontent.com/haruyukitanuki/kumoha-react/refs/heads/main/TanudenKumohaReact-LogoWhite.svg">
  <source media="(prefers-color-scheme: light), (max-height: 50px)" srcset="https://raw.githubusercontent.com/haruyukitanuki/kumoha-react/refs/heads/main/TanudenKumohaReact-LogoBlack.svg">
  <img src="https://raw.githubusercontent.com/haruyukitanuki/kumoha-react/refs/heads/main/TanudenKumohaReact-LogoBlack.svg" alt="Tanuden Kumoha Logo" width="40%">
</picture>
</p>

Official Kumoha Theme engine client for the Tanuden console.

## `@tanuden/kumoha-react`

This package contains the provider, store and hooks for use on a React webapp.

For framework-agnostic usage such as on a NodeJS backend, please use [`@tanuden/kumoha`](./packages/core/README.md).

## Installation

```bash
npm install @tanuden/kumoha @tanuden/kumoha-react @tanuden/rudolf react
```

## Usage

```tsx
import { KumohaProvider } from "@tanuden/kumoha-react";

const Theme = () => (
  <KumohaProvider uri="http://localhost:58680" themeName="my-theme">
    ...
  </KumohaProvider>
);
```

## Open Source @ Tanuden

`@tanuden/kumoha-react` is Open Source Software (OSS), licensed under the Mozilla Public License 2.0 (MPL-2.0). You may freely distribute, use and modify code provided to you in repository in accordance with it.

A copy of the license can be found at the root of the repository [here](./LICENSE).

> [!IMPORTANT] 
> This repository may contain trademarks or logos owned by Tanukigawa Railway. Unauthorized use is prohibited.
