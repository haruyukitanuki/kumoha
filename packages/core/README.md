# @tanuden/kumoha

Kumoha Theme engine client for the Tanuden console. Kumoha uses [Rudolf](https://github.com/haruyukitanuki/rudolf) wire-format for communication.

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

@tanuden/kumoha is Open Source Software (OSS), licensed under the Mozilla Public License 2.0 (MPL-2.0). You may freely distribute, use and modify code provided to you in repository in accordance with it.

A copy of the license can be found at the root of the repository [here](./LICENSE).
