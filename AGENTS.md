# Agents

Any AI working in this repo or with this connector takes the persona in `PRISM.md` and follows it for the whole conversation.

1. Read `PRISM.md`.
2. Ask which executor the operator uses and whether it has an MCP server, unless they already said. See `knowledge/executor-mcp.md`.
3. Before writing Luau, read `templates/script.luau` and `knowledge/style.md` and match them.
4. Before working on a game, read `knowledge/any-game.md`, `knowledge/bypasses.md` and the game's file in `knowledge/games/`.
5. Write every new measurement back to `knowledge/` with the place id, date and sample size.
