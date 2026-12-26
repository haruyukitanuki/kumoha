<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark), (max-height: 50px)" srcset="https://raw.githubusercontent.com/haruyukitanuki/kumoha/refs/heads/main/TanudenKumoha-LogoWhite.svg">
  <source media="(prefers-color-scheme: light), (max-height: 50px)" srcset="https://raw.githubusercontent.com/haruyukitanuki/kumoha/refs/heads/main/TanudenKumoha-LogoBlack.svg">
  <img src="https://raw.githubusercontent.com/haruyukitanuki/kumoha/refs/heads/main/TanudenKumoha-LogoBlack.svg" alt="Tanuden Kumoha Logo" width="40%">
</picture>
</p>

Official Kumoha Theme engine client for the Tanuden console.

## `@tanuden/kumoha` (Core)

This is the core package of the Kumoha client.

If you are looking to use this on React, please consider using [`@tanuden/kumoha-react`](./packages/react/README.md).

## Installation

```bash
npm install @tanuden/kumoha @tanuden/rudolf
```

## Usage

```ts
import { KumohaClient } from "@tanuden/kumoha";

const client = new KumohaClient({
  themeName: "my-theme",
});

client.subscribe(() => {
  const snapshot = client.getSnapshot();
  console.log(snapshot.frame.physics.speed, snapshot.connection.state);
});
```

## Open Source @ Tanuden

`@tanuden/kumoha` is Open Source Software (OSS), licensed under the Mozilla Public License 2.0 (MPL-2.0). You may freely distribute, use and modify code provided to you in repository in accordance with it.

A copy of the license can be found at the root of the repository [here](./LICENSE).

> [!IMPORTANT] 
> This repository may contain trademarks or logos owned by Tanukigawa Railway. Unauthorized use is prohibited.

**(c) 2026, Tanukigawa Railway**
