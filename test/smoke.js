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
	ok(ins.includes('prism_persona'), name + ' instructions name prism_persona')
	ok(ins.includes('executor'), name + ' instructions ask for the executor')
	const tools = (await c.listTools()).tools.map((t) => t.name).sort()
	ok(tools.join() === 'prism_knowledge_list,prism_knowledge_read,prism_knowledge_search,prism_persona', name + ' tools ' + tools.join(' '))
	const p = await c.callTool({ name: 'prism_persona', arguments: {} })
	ok(p.content[0].text.includes('[prism] What can i brew up for ya?'), name + ' persona has the opening line')
	const l = (await c.callTool({ name: 'prism_knowledge_list', arguments: {} })).content[0].text.split('\n')
	ok(l.includes('templates/script.luau') && l.includes('knowledge/bypasses.md') && l.includes('knowledge/executor-mcp.md'), name + ' list has ' + l.length + ' files')
	const r = await c.callTool({ name: 'prism_knowledge_read', arguments: { path: 'knowledge/games/bedwars-1.8.md' } })
	ok(r.content[0].text.startsWith('# 1.8 Bedwars'), name + ' read bedwars')
	const bad = await c.callTool({ name: 'prism_knowledge_read', arguments: { path: '../package.json' } })
	ok(bad.isError === true, name + ' read outside knowledge refused')
	const s = await c.callTool({ name: 'prism_knowledge_search', arguments: { query: 'leaky bucket' } })
	ok(s.content[0].text.includes('knowledge/'), name + ' search leaky bucket')
	const pr = await c.getPrompt({ name: 'prism', arguments: { task: 'esp' } })
	ok(pr.messages[0].content.text.endsWith('esp'), name + ' prompt carries task')
	const res = (await c.listResources()).resources
	ok(res.some((x) => x.uri === 'prism://persona') && res.some((x) => x.uri === 'prism://doc/knowledge/style.md'), name + ' resources ' + res.length)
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
