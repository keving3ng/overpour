# Homelab deployment

## Current deployment

- Host: Jonas (`192.168.0.126`)
- Primary private URL: [https://overpour.keglab.dev](https://overpour.keglab.dev)
- Direct LAN fallback: [http://192.168.0.126:8081](http://192.168.0.126:8081)
- Container: `overpour`, using `nginxinc/nginx-unprivileged:alpine`
- Port mapping: host `8081` to container `8080`
- Restart policy: `unless-stopped`
- Lifecycle: managed by this repo's `compose.yaml` over Docker SSH
- Reverse proxy: Jonas Caddy, currently running image `caddy:overpour-route-v2`
- App data stays in each browser's local storage; the server container is stateless.

The HTTPS hostname resolves through the home AdGuard wildcard rewrite to Jonas's LAN IP. Verified on 2026-09-26: the HTTPS page and `/sw.js` both return HTTP 200, so the PWA service worker is available on the secure origin.

## HTTPS and offline installation

Browsers require HTTPS (or localhost) to install a service worker. Overpour now uses the existing Jonas Caddy and `keglab.dev` path; keep Tailscale HTTPS disabled. Caddy obtains certificates with Cloudflare DNS-01 and the wildcard AdGuard rewrite keeps the service on the home network. A public certificate for `overpour.keglab.dev` lists that app hostname in Certificate Transparency logs, but does not disclose Jonas's Tailscale device name or tailnet DNS name.

`jonas-config/services/manifest.yml` registers `overpour.keglab.dev` on port 8081. Caddy was rebuilt from a minimal context containing that manifest and redeployed with its existing protected environment file and data mount. Its generated config includes the route and its dashboard includes the Overpour card. This does not publish a public app route by itself; keep the existing private DNS and firewall arrangement.

Important follow-up: the manifest registration and supporting `jonas-config` work are currently uncommitted local changes. The live Caddy image has the route, but rebuilding Caddy from the older committed manifest could remove it. Preserve and commit/publish the manifest change before the next routine Caddy rebuild. The old Caddy image remains available locally on Jonas for rollback.

## Updating the running container

With Docker CLI, installed project dependencies, the adjacent `jonas-config` checkout, and SSH access to Jonas, deploy app changes from this repo with:

```sh
npm run homelab:deploy
```

Check or stream logs with `npm run homelab:status` and `npm run homelab:logs`. Compose builds from the current source and uses SSH to control Jonas; it does not need Docker context setup, GitHub credentials, or a Tailscale CI auth key. Set `JONAS_DOCKER_HOST` to an `ssh://` endpoint if the LAN address is not available. The deploy script runs `npm run build` first, so run `npm install` once if dependencies are not installed.

The initial handoff from the manually started container to Compose is complete. The container has no persistent data; subsequent deployments can use Compose directly.

For later projects, a checked-in `compose.yaml` and `~/code/jonas-config/scripts/keg launch` provide the same repeatable pattern. GitHub Actions can remain the route for projects that need CI releases; it is unnecessary for private home prototypes.
