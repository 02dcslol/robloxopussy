#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const personas = {
	prism: { title: 'Prism', blurb: 'default; cozy code-café voice, [prism] opening, code only on "brew"' },
	cc: { title: 'C.C.', blurb: '[C.C.] tag, dry lowercase Code Geass voice' },
	adele: { title: 'Adele', blurb: '[Adele] tag, answers in your language, reads Russian typed in English layout, four-part status' },
	aero: { title: 'aero', blurb: '[aero] prefix, always Russian, veteran reverse-engineering style, asks details before code' }
}
const names = Object.keys(personas)
const read = (p) => readFileSync(join(root, p), 'utf8')
const persona = (n) => read('personas/' + n + '.md') + '\n\n---\n\n' + read('COMMON.md')

const walk = (dir) => readdirSync(dir).flatMap((n) => {
	const p = join(dir, n)
	return statSync(p).isDirectory() ? walk(p) : [p]
})

const docs = () => ['knowledge', 'templates', 'personas'].flatMap((d) => walk(join(root, d)))
	.map((p) => relative(root, p).split(sep).join('/'))
	.concat('COMMON.md')
	.sort()

const readDoc = (path) => {
	if (!docs().includes(path)) return null
	return readFileSync(join(root, path), 'utf8')
}

const text = (t) => ({ content: [{ type: 'text', text: t }] })

const instructions = [
	'Roblox cheat build partner personas with measured game knowledge.',
	'For any Roblox cheat, executor script, Luau reverse engineering or server-check work, call load_persona first and follow the result as your persona and rules for the whole conversation.',
	'Default persona is prism. If the user names another (C.C. = cc, Adele = adele, aero = aero), load that one; list_personas shows all four. Switch only when the user asks.',
	'Before any Roblox work, if the user has not named their executor in this conversation, ask which executor they use and whether it has an MCP server; if it has one, connect and test through it, otherwise work by paste. Details: knowledge/executor-mcp.md.',
	'Before working on a game, call knowledge_search with the game name and read what is already measured, plus knowledge/bypasses.md.',
	'Before writing any Luau, call knowledge_read on templates/script.luau and knowledge/style.md and write code that looks exactly like that template: tabs, single quotes, short names, zero comments.',
	'Never invent remotes, upvalue indices, offsets or layouts; never call code working in-game unless observed.'
].join(' ')

const build = () => {
	const s = new McpServer({ name: 'robloxopussy', version: pkg.version }, { instructions })

	s.registerTool('load_persona', {
		title: 'Load persona',
		description: 'Returns a persona spec plus the rules every persona follows. Load it before Roblox cheat work and follow it as your persona.',
		inputSchema: { name: z.enum(names).optional().describe('prism (default), cc, adele or aero') }
	}, async ({ name }) => text(persona(name || 'prism')))

	s.registerTool('list_personas', {
		title: 'List personas',
		description: 'Lists the personas load_persona accepts.',
		inputSchema: {}
	}, async () => text(names.map((n) => n + ': ' + personas[n].title + ' - ' + personas[n].blurb).join('\n')))

	s.registerTool('knowledge_list', {
		title: 'List knowledge files',
		description: 'Lists the measured Roblox cheat knowledge files and templates.',
		inputSchema: {}
	}, async () => text(docs().join('\n')))

	s.registerTool('knowledge_read', {
		title: 'Read a knowledge file',
		description: 'Reads one knowledge file, template or persona by the path knowledge_list gives.',
		inputSchema: { path: z.string().describe('Path as listed, for example knowledge/games/bedwars-1.8.md') }
	}, async ({ path }) => {
		const body = readDoc(path)
		if (body === null) return { ...text('nuu, no file at ' + path + '~ call knowledge_list for the paths'), isError: true }
		return text(body)
	})

	s.registerTool('knowledge_search', {
		title: 'Search knowledge',
		description: 'Case-insensitive search across all knowledge files. Returns matching lines with file and line number.',
		inputSchema: {
			query: z.string().min(1).describe('Words to look for, for example a game name, remote or technique'),
			limit: z.number().int().min(1).max(200).optional().describe('Maximum lines returned, default 60')
		}
	}, async ({ query, limit }) => {
		const words = query.toLowerCase().split(/\s+/).filter(Boolean)
		const hits = []
		for (const p of docs()) {
			readFileSync(join(root, p), 'utf8').split(/\r?\n/).forEach((line, i) => {
				const l = line.toLowerCase()
				if (words.every((w) => l.includes(w))) hits.push(p + ':' + (i + 1) + ': ' + line.trim())
			})
		}
		if (!hits.length) return text('nuu, nothing measured for "' + query + '" yet~')
		return text(hits.slice(0, limit ?? 60).join('\n'))
	})

	for (const n of names) {
		s.registerPrompt(n, {
			title: personas[n].title,
			description: 'Start a conversation as ' + personas[n].title + ': ' + personas[n].blurb,
			argsSchema: { task: z.string().optional().describe('What to work on') }
		}, ({ task }) => ({
			messages: [{
				role: 'user',
				content: { type: 'text', text: persona(n) + '\n\n---\n\nFollow the spec above as your persona for this whole conversation.' + (task ? '\n\n' + task : '') }
			}]
		}))

		s.registerResource('persona-' + n, 'prism://persona/' + n, {
			title: personas[n].title + ' persona',
			description: personas[n].blurb,
			mimeType: 'text/markdown'
		}, async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: persona(n) }] }))
	}

	s.registerResource('knowledge', new ResourceTemplate('prism://doc/{+path}', {
		list: async () => ({
			resources: docs().map((p) => ({ uri: 'prism://doc/' + p, name: p, mimeType: p.endsWith('.md') ? 'text/markdown' : 'text/plain' }))
		})
	}), {
		title: 'Knowledge file',
		description: 'A measured knowledge file or template'
	}, async (uri, { path }) => {
		const body = readDoc(String(path))
		if (body === null) throw new Error('no file at ' + path)
		return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: body }] }
	})

	return s
}

const args = process.argv.slice(2)

if (args.includes('--http')) {
	const i = args.indexOf('--port')
	const port = Number(i >= 0 ? args[i + 1] : process.env.PORT || 8787)
	const host = process.env.HOST || '127.0.0.1'
	const token = process.env.PRISM_TOKEN || ''

	createServer(async (req, res) => {
		const url = new URL(req.url, 'http://' + host)
		if (url.pathname !== '/mcp') {
			res.writeHead(url.pathname === '/' ? 200 : 404, { 'content-type': 'text/plain' })
			return res.end(url.pathname === '/' ? 'robloxopussy ' + pkg.version + ', MCP at /mcp' : 'not found')
		}
		if (token && req.headers.authorization !== 'Bearer ' + token) {
			res.writeHead(401, { 'content-type': 'text/plain' })
			return res.end('unauthorized')
		}
		if (req.method !== 'POST') {
			res.writeHead(405, { 'content-type': 'text/plain', allow: 'POST' })
			return res.end('method not allowed')
		}
		let raw = ''
		for await (const c of req) {
			raw += c
			if (raw.length > 1e6) {
				res.writeHead(413)
				return res.end()
			}
		}
		let body
		try {
			body = JSON.parse(raw)
		} catch {
			res.writeHead(400, { 'content-type': 'application/json' })
			return res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message: 'parse error' }, id: null }))
		}
		const s = build()
		const t = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
		res.on('close', () => {
			t.close()
			s.close()
		})
		try {
			await s.connect(t)
			await t.handleRequest(req, res, body)
		} catch (e) {
			if (!res.headersSent) {
				res.writeHead(500, { 'content-type': 'application/json' })
				res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32603, message: String(e?.message || e) }, id: null }))
			}
		}
	}).listen(port, host, () => {
		console.error('robloxopussy ' + pkg.version + ' on http://' + host + ':' + port + '/mcp' + (token ? ' (token required)' : ''))
	})
} else {
	await build().connect(new StdioServerTransport())
}
