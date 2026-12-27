# Private AI workshop

The public GitHub Pages build works without an AI service. Players can build, preview, save and share cars locally. AI controls only appear if an authenticated, same-origin `/api/workshop` route returns `{"enabled":true}`. There are no player-facing connection settings, model names, API tokens or the private host addresses.

**Hosting it:** use [deploy/private-host](../deploy/private-host/README.md). It includes the login check and injects the bridge token itself, so `BRIDGE_TOKEN` and a separate proxy are not needed. The rest of this page covers running the bridge on its own.

## Deployment boundary

The authenticated private game host calls a private car-design bridge. Only the bridge contacts Ollama.

Keep Ollama on loopback or a private network interface. Do not publish its port, add wildcard CORS, or forward it directly to the Internet. The bridge forwards only a validated car brief to a fixed server-configured model, and returns a validated design. It cannot pull models, execute code, accept arbitrary upstream URLs, or make Ollama tool calls.

A static GitHub Pages site cannot host this backend or keep a secret. For AI use, serve the game and the `/api/` routes behind an authenticated HTTPS host. A private host is a suitable option for authorised private-network members. If you later want public users to use AI, put an identity-aware gateway and per-user quotas in front of the bridge; hiding its address is not authentication.

## Bridge configuration (server only)

Node 22 or newer; no runtime packages needed. Set these environment variables through the server's private service configuration, outside the repository:

| Variable | Meaning |
| --- | --- |
| `OLLAMA_URL` | Private URL of Ollama; defaults to `http://127.0.0.1:11434` if colocated |
| `OLLAMA_MODEL` | Name of an installed local model with structured-output support; no default model is selected or downloaded |
| `BRIDGE_TOKEN` | A server-only secret of at least 24 characters; injected by the authenticated reverse proxy, never sent to the browser |
| `ALLOWED_ORIGINS` | Exact HTTPS game origin; comma-separated if necessary, no wildcard |
| `BRIDGE_HOST` | Keep `127.0.0.1` when the proxy runs on the same machine |
| `BRIDGE_PORT` | Defaults to `8787` |

Run `npm run bridge` using that environment. The executable refuses to start without the server token. It remains unavailable for generation until an installed model is configured.

Configure the reverse proxy to:

1. Authenticate every game and `/api/` request before forwarding it. Keep its listener reachable only through your chosen private/authenticated ingress.
2. Forward `/api/workshop` and `/api/car` to the bridge. If the private game is under a path prefix, strip that prefix for these upstream routes.
3. **Overwrite**, rather than pass through, the upstream `Authorization` header with `Bearer <BRIDGE_TOKEN>` from server-side configuration. Browser requests must never receive this token.
4. Serve the rest of this repository as static files, excluding `.git`, `.env`, `tools`, tests and server configuration. Use secure HttpOnly/SameSite session cookies if your ingress uses browser sessions.
5. Keep request logs free of car briefs, prompts and credentials. The bridge deliberately does not log them.

The browser uses same-origin requests and existing host authentication. It never connects to Ollama directly. The service worker excludes all `/api/` responses from caching.

## Limits and validation

One model request at a time, at least two seconds between requests, a 4 KiB brief limit, a 60-second upstream timeout and a bounded response. Errors omit upstream details. The model returns JSON constrained by a schema; both bridge and browser validate it. Dimensions and performance are clamped, unknown fields are discarded, and descriptions are rendered as text. Shared designs contain only car data, never code or remote assets.

The frontend supports up to 24 locally saved custom cars and share codes. It does not silently publish people's details or add cars to a global shared database. Local browser storage is best-effort and can be cleared by the browser; copy a share code for designs you want to keep.

## Validation and status

`npm test` exercises the bridge using a mocked Ollama response, including authentication, origin restrictions, invalid model JSON and request limits. No live model, private network connection or deployment has been configured or verified by this change. Those are a separate server setup step.

API shape follows Ollama's [chat endpoint](https://docs.ollama.com/api/chat) and [structured outputs](https://docs.ollama.com/capabilities/structured-outputs). The game requests a bounded procedural design brief, not an arbitrary generated mesh or executable code.
