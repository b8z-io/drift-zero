# A private Drift Zero host

One container serves the game and the car workshop. Cloudflare Access does the login. Nothing is published on the host, and Ollama is never exposed.

    phone -> Cloudflare Access -> tunnel -> game container -> Ollama

The container checks Cloudflare's signed login on every request, so it refuses anyone who reaches it another way. With no login configured it serves the game to anyone and switches the AI off.

Keep addresses, host names and login settings in `.env` or in a compose file on the server. This repository is public.

## In Cloudflare

1. Zero Trust, Networks, Tunnels: create a tunnel, or use the one you have. Add a public hostname, service `http://game:28417`.
2. Zero Trust, Access, Applications: add a self-hosted application for that hostname. Allow your company's email domain. Copy its AUD tag.

Make the Access application before the hostname goes live.

## On the server

    git clone https://github.com/b8z-io/drift-zero && cd drift-zero/deploy/private-host
    cp .env.example .env && nano .env
    docker compose up -d --build
    docker compose run --rm game node tools/doctor.mjs

The doctor checks each link, lists the installed models and designs three cars. It says what to fix.

**Already running cloudflared in Docker?** Delete the last two lines of `.env`, then put that container on this network: `docker network connect drift-zero_web <its name>`. That lasts until the container is recreated, so add `drift-zero_web` to its compose file as well.

**Ollama runs straight on the server?** On Linux it listens on 127.0.0.1, which containers cannot see. Set `OLLAMA_HOST` to the Docker bridge address (usually `172.17.0.1`), not `0.0.0.0`, and allow this stack through the host firewall if there is one. Anything else using `localhost:11434` will need the new address too.

**Ollama runs in a container?** Use `OLLAMA_URL=http://<its name>:11434` and connect it with `docker network connect drift-zero_web <its name>`.

## Updating

    git pull && docker compose up -d --build

## Limits

One design at a time, two seconds apart, 20 per person per hour. With the login on, cars go into a shared fleet of up to 40 that anyone signed in can add to or delete from. It lives in the `fleet` volume as `fleet.json`, which also keeps the last 50 deleted cars and who added or removed each one. Without Ollama, the AI button stays hidden or fails politely and the local builder still works.
