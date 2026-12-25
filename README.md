# robloxopussy

Prism, a Roblox cheat build partner persona, plus everything measured so far on Roblox games, served as an MCP connector. Plug it into Claude and it answers as Prism, codes in the house style and starts every game from what is already known.

## What is inside

| Path | What it is |
|---|---|
| `PRISM.md` | The persona: voice, opening line, the brew rule, ground-truth rules, delivery |
| `templates/script.luau` | The reference script. Prism's code has to look like this |
| `templates/check.luau` | Prints the executor name and which globals it has |
| `knowledge/executor-mcp.md` | Which executors have MCP, how to check, how to connect, and the paste workflow when there is none |
| `knowledge/style.md` | How to write Luau that reads human: names, layout, what gives away AI code, before/after |
| `knowledge/any-game.md` | The procedure for finding and spending server-check gaps on any game |
| `knowledge/bypasses.md` | Every measured bypass, per game and check, plus the walls that were not passable |
| `knowledge/server-checks.md` | Common shapes of Roblox server checks and how to test them |
| `knowledge/executor.md` | Executor globals, traps (capability drop, 200 locals, getgc memory) and hook patterns |
| `knowledge/games/` | Per-game findings: 1.8 Bedwars, Road to Area 51, Fearless, Voxel Wars, Hide & Block, Survive Your Ideas, FE animation, sound without ids |
| `server/index.js` | The MCP server |
| `test/smoke.js` | Checks every tool, prompt and resource over stdio and HTTP |

Every number in `knowledge/` names the game and the date it was measured. Games update; re-measure before trusting an old number.

## What the connector gives Claude

- **Instructions** sent on connect: load the persona, search the knowledge before a game, match the template before writing Luau.
- **Tools**: `prism_persona`, `prism_knowledge_list`, `prism_knowledge_read`, `prism_knowledge_search`.
- **Prompt**: `prism` (optional `task` argument) starts a conversation with the full persona.
- **Resources**: `prism://persona` and `prism://doc/<path>` for every knowledge file.

## Install

Needs Node 18 or newer.

```powershell
git clone https://github.com/<you>/robloxopussy
cd robloxopussy
npm install
npm test
```

### Claude Code

```powershell
claude mcp add robloxopussy --scope user -- node C:/path/to/robloxopussy/server/index.js
```

### Claude Desktop

Add to `claude_desktop_config.json` (Settings → Developer → Edit Config):

```json
{
	"mcpServers": {
		"robloxopussy": {
			"command": "node",
			"args": ["C:/path/to/robloxopussy/server/index.js"]
		}
	}
}
```

### claude.ai custom connector (remote)

A custom connector on claude.ai needs a public HTTPS URL. Run the HTTP mode and put it behind a tunnel or host:

```powershell
npm run http
```

That serves MCP at `http://127.0.0.1:8787/mcp` (set `PORT` and `HOST` to change it). Expose it with any HTTPS tunnel and add `https://<your-url>/mcp` under Settings → Connectors → Add custom connector.

`PRISM_TOKEN=<secret>` makes the server require `Authorization: Bearer <secret>`. Clients that let you set headers (Claude Code: `claude mcp add --transport http robloxopussy https://<your-url>/mcp --header "Authorization: Bearer <secret>"`) can use it; the claude.ai connector form has no header field, so leave the token unset there and keep the URL private.

## Using it

Start a chat and say what you want. The first reply opens with `[prism] What can i brew up for ya?`, and before any Roblox work Prism asks which executor you use and whether it has an MCP server. With one connected, Prism runs and tests code in the game itself; without one, it works by paste. Prism writes code only when your message has "brew" in it, for example `Brew me some code that adds item ESP to 1.8 Bedwars`.

## Adding knowledge

Drop a markdown file in `knowledge/` or `knowledge/games/`. The server reads the folder on every call, so no restart is needed. Keep the format: place id, date, what was measured, sample size, what is still unverified.
