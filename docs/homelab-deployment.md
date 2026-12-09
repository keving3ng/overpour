# Homelab deployment

Overpour is deployed on Jonas through the Keg control plane in the adjacent
`jonas-config` repository. Its primary private URL remains
[https://overpour.keglab.dev](https://overpour.keglab.dev), with LAN fallback
[http://192.168.0.126:8081](http://192.168.0.126:8081).

## Deploy and inspect

```sh
npm run homelab:deploy
npm run homelab:status
npm run homelab:logs
../jonas-config/scripts/keg releases
../jonas-config/scripts/keg rollback RELEASE_ID
```

The client needs Python 3 and the Mac's existing Jonas SSH identity. It runs the
Vite build locally, uploads only `Dockerfile` and `dist`, builds the image on Jonas,
validates the current server configuration, then deploys and waits for health.
No local Docker client, new GitHub credentials, or Tailscale CI key is required.
Set `KEG_SSH_HOST=root@<Jonas-Tailscale-address>` when using a reachable remote SSH
endpoint. DNS and private app reachability still depend on the caller's network.

`keg.json` defines build inputs and application requirements. The live Keg catalog
owns the container port 8080, host mapping 8081, hostname, limits and networks.
Configuration mismatches queue Workbench infrastructure requests automatically;
set `WORKBENCH_TASK_ID` when working from a task. Do not put secrets in descriptors
or tickets. The central contract is
[documented here](../../jonas-config/docs/KEG-WORKBENCH-CONTRACT.md).

## Ownership and persistence

The former Compose-managed container was adopted by Keg after verifying its owner
and lack of server-side volumes. Deployments retain the previous container until
HTTP health succeeds and restore it on failure. Successful deployments return an
immutable image ID and a release ID. The root Compose file is a local reference;
never use it to manage the Jonas container.

All user data remains in each browser's local storage. The server is stateless;
there is no server data migration. Container updates introduce a short app restart.

Caddy retains the existing private HTTPS route and Cloudflare DNS-01 certificates.
The AdGuard wildcard points `*.keglab.dev` to the LAN IP. Tailscale HTTPS remains
disabled; Keg uses the existing SSH identity and Caddy HTTPS instead. Certificate
Transparency exposes app hostnames, not Jonas's tailnet name. The service worker
at `/sw.js` has been verified over HTTPS after the Keg migration.
