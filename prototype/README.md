# Shared Core Vault Prototype

A local prototype with 12 playbooks assembled into one Obsidian-compatible vault, a keyword-search API, and separate personal notes for each user. It uses only the Python 3 standard library (with SQLite FTS5).

Open `releases/v1` directly in Obsidian and start at `Home.md`. Nine playbooks preserve their existing Markdown guides. The app release, marketing campaign, and cross-surface adaptation guides were generated from their Flow Builder JSON. All original Flow Builder files are copied unchanged into `_Attachments/flows/`.

## Run locally

```sh
python3 test_server.py
python3 server.py add-user alice
python3 server.py serve --port 8765
```

The server listens only on `127.0.0.1`. The add-user command stores a generated token in `state/token-alice` with permissions restricted to the file owner. Include it in requests as `Authorization: Bearer <token>`.

## API

- `GET /notes`: shared playbooks and the authenticated user's personal entries.
- `GET /note?id=app-release`: a core playbook and this user's annotations.
- `GET /note?layer=personal&id=<id>`: one of this user's personal entries.
- `GET /search?q=supabase`: combined keyword search over the core and this user's entries.
- `GET /flow?id=app-release`: the original Flow Builder JSON.
- `POST /personal`: create a personal note with `{"kind":"note","title":"...","body":"..."}`, or an annotation with `{"kind":"annotation","target":"app-release","body":"..."}`.
- `DELETE /personal?id=<id>`: delete one of this user's personal entries.
- `GET /export`: download an Obsidian vault ZIP containing the core and only this user's entries.

## Data and updates

The core is a versioned release verified against SHA-256 hashes at startup. Each user has a separate SQLite database. The bearer token determines which database is used. Annotations refer to stable playbook IDs and record the hash of the note when written. If a later release changes or removes that note, the annotation remains and is marked for review.

To prepare another release from `the playbook source directory`, run `python3 build_core.py --version v2`. Existing releases cannot be overwritten by this builder. Switching releases requires restarting the server with `--release releases/v2` and the same state directory.

## Before offering this as a service

- The playbooks are marked `staged` because they have not been reviewed for redistribution. Personal infrastructure references were removed from the Obsidian guide before it was copied into the app.
- Search is keyword-based; there are no embeddings.
- This prototype has a REST API, but no MCP endpoint, web interface, user login system, TLS, or encryption at rest for personal data.
- Do not expose this local server directly to the internet.
