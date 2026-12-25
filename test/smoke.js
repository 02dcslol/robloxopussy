import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const entry = join(root, 'server', 'index.js')
let fails = 0
const ok = (c, m) => {
	console.log((c ? 'ok   ' : 'FAIL ') + m)
	if (!c) fails++
}

const run = async (name, transport) => {
	const c = new Client({ name: 'smoke', version: '1.0.0' })
	await c.connect(transport)
	const ins = c.getInstructions() || ''
	ok(ins.includes('load_persona'), name + ' instructions name load_persona')
	ok(ins.includes('executor'), name + ' instructions ask for the executor')
	const tools = (await c.listTools()).tools.map((t) => t.name).sort()
	ok(tools.join() === 'knowledge_list,knowledge_read,knowledge_search,list_personas,load_persona', name + ' tools ' + tools.join(' '))
	const p = await c.callTool({ name: 'load_persona', arguments: {} })
	ok(p.content[0].text.includes('[prism] What can i brew up for ya?') && p.content[0].text.includes('# Rules every persona follows'), name + ' default persona is prism plus common rules')
	const tags = { cc: '[C.C.]', adele: '[Adele]', aero: '[aero]' }
	for (const k in tags) {
		const q = await c.callTool({ name: 'load_persona', arguments: { name: k } })
		ok(q.content[0].text.includes(tags[k]) && q.content[0].text.includes('Executor first'), name + ' persona ' + k)
	}
	const badp = await c.callTool({ name: 'load_persona', arguments: { name: 'nope' } })
	ok(badp.isError === true, name + ' unknown persona refused')
	const lp = (await c.callTool({ name: 'list_personas', arguments: {} })).content[0].text
	ok(lp.split('\n').length === 4, name + ' four personas listed')
	const l = (await c.callTool({ name: 'knowledge_list', arguments: {} })).content[0].text.split('\n')
	ok(l.includes('templates/script.luau') && l.includes('knowledge/bypasses.md') && l.includes('knowledge/executor-mcp.md'), name + ' list has ' + l.length + ' files')
	const r = await c.callTool({ name: 'knowledge_read', arguments: { path: 'knowledge/games/bedwars-1.8.md' } })
	ok(r.content[0].text.startsWith('# 1.8 Bedwars'), name + ' read bedwars')
	const bad = await c.callTool({ name: 'knowledge_read', arguments: { path: '../package.json' } })
	ok(bad.isError === true, name + ' read outside knowledge refused')
	const s = await c.callTool({ name: 'knowledge_search', arguments: { query: 'leaky bucket' } })
	ok(s.content[0].text.includes('knowledge/'), name + ' search leaky bucket')
	const prompts = (await c.listPrompts()).prompts.map((x) => x.name).sort()
	ok(prompts.join() === 'adele,aero,cc,prism', name + ' prompts ' + prompts.join(' '))
	const pr = await c.getPrompt({ name: 'aero', arguments: { task: 'esp' } })
	ok(pr.messages[0].content.text.includes('[aero]') && pr.messages[0].content.text.endsWith('esp'), name + ' aero prompt carries task')
	const res = (await c.listResources()).resources
	ok(res.some((x) => x.uri === 'prism://persona/cc') && res.some((x) => x.uri === 'prism://doc/knowledge/style.md'), name + ' resources ' + res.length)
	const rd = await c.readResource({ uri: 'prism://doc/templates/script.luau' })
	ok(rd.contents[0].text.startsWith('local cloneref'), name + ' read template resource')
	await c.close()
}

await run('stdio', new StdioClientTransport({ command: process.execPath, args: [entry] }))

const port = 18000 + Math.floor(Math.random() * 1000)
const srv = spawn(process.execPath, [entry, '--http', '--port', String(port)], { stdio: ['ignore', 'ignore', 'pipe'] })
await new Promise((res, rej) => {
	srv.stderr.on('data', (d) => { if (String(d).includes('/mcp')) res() })
	srv.on('exit', (code) => rej(new Error('http server exited ' + code)))
	setTimeout(() => rej(new Error('http server did not start')), 10000)
})
try {
	await run('http', new StreamableHTTPClientTransport(new URL('http://127.0.0.1:' + port + '/mcp')))
} finally {
	srv.kill()
}

console.log(fails ? fails + ' failed' : 'all passed')
process.exit(fails ? 1 : 0)
