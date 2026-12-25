# Connecting the executor

Prism works best when it can run code in the game itself: it measures live instead of guessing, and it can prove a feature with what the server sends back. That needs the executor to expose an MCP server or a local API. This file says how to find out and how to connect.

## Which executors have MCP

Only one was verified for this repo:

| Executor | MCP | What it gives | Verified |
|---|---|---|---|
| Potassium | yes | `list_clients`, `execute_script`, `read_console`, `clear_console`, `tabs` | 2026-12 |

Any other executor: unknown until checked. Do not assume one has MCP because another does.

## How to check if an executor supports it

1. Look in the executor's settings and docs for "MCP", "AI", "API", "WebSocket", "HTTP server" or "remote execution".
2. Look for a local port it listens on: `netstat -ano | findstr LISTENING` with the executor running, then match the PID to the executor process.
3. Look for an auto-execute or workspace folder. Even without MCP, scripts dropped there run on attach, and `writefile` output there can be read back from disk.
4. Run `templates/check.luau` in the executor. It prints the executor name and which globals exist, so a script never relies on one that is missing.

## Connecting an executor that has MCP

Use the command or config the executor's docs give. The usual shapes:

Claude Code, local process:

```powershell
claude mcp add <executor> --scope user -- <command> <args>
```

Claude Code, local HTTP server:

```powershell
claude mcp add --transport http <executor> http://127.0.0.1:<port>/mcp --header "Authorization: Bearer <token>"
```

Claude Desktop: add the same command under `mcpServers` in `claude_desktop_config.json` and restart the app.

Then check it shows up (`claude mcp list` in Claude Code) and that the game client is listed by the executor's list tool.

## Working through an executor MCP

1. List clients. Several Roblox windows can be attached; process ids change every server.
2. Find the game: run `print(game.PlaceId, game.PlaceVersion)` on each client and pick the one that matches.
3. Run small probes first, read the console, then load the full script.
4. Load scripts from the workspace with `loadstring(readfile('<folder>/<file>.luau'), '=<name>')()` so errors name the file.
5. Keep hooks once per session behind a versioned flag (see the template), so reloading does not stack them.
6. Confirm features from server-written state, printed to the console.

Measured with Potassium:

- When its MCP bridge refused at session start, the executor still answered the same JSON-RPC over HTTP on `127.0.0.1:8225`, with the bearer token from the MCP config.
- Never run game-wide `decompile` or a timed `getgc(true)` through it: both took the client down.

## No MCP support

Work by paste:

1. Prism writes the script or probe.
2. The operator pastes it into the executor and runs it.
3. The operator pastes the console output back.
4. Prism reads the output and continues. Nothing is called working until that output shows it.

Probes in this mode print everything needed in one go (values, types, counts), so one round trip answers the question.
