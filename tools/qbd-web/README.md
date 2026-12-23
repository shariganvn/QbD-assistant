# Web front end

React, TypeScript and Mantine, built with Vite into `qbd_core/webui/`. The `serve` command serves
that folder under `/app/` next to a JSON API under `/api/`; nothing is loaded from the network.

```powershell
npm ci
```

```powershell
npm run build
```

Restart `serve` after a build, then open `http://127.0.0.1:8765/app/`.
