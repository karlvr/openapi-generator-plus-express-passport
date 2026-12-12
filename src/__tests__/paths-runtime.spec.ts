import path from 'path'
import { RuntimeServer, startRuntimeServer } from './runtime/server'

/* The runtime tests need the compiled server, so they do not run when the tests skip compiling */
const describeRuntime = process.env.SKIP_COMPILE ? describe.skip : describe

describeRuntime('paths', () => {
	let server: RuntimeServer

	beforeAll(async() => {
		server = await startRuntimeServer(path.join(__dirname, '..', '..', '__tests__', 'runtime', 'paths.yml'))
	})

	afterAll(async() => {
		await server?.close()
	})

	beforeEach(() => {
		server.calls.length = 0
	})

	async function expectCall(method: string, urlPath: string, operation: string, args: unknown[]) {
		const response = await fetch(`${server.baseUrl}${urlPath}`, { method })
		expect(response.status).toBe(204)
		expect(server.calls).toHaveLength(1)
		expect(server.calls[0].operation).toBe(operation)
		expect(server.calls[0].args).toEqual(args)
	}

	test('a path parameter', async() => {
		await expectCall('GET', '/users/42', 'getUser', [42])
	})

	test('a path parameter whose name is not an identifier', async() => {
		await expectCall('GET', '/items/abc/detail', 'getItemDetail', ['abc'])
	})

	test('a path parameter before a literal suffix', async() => {
		await expectCall('GET', '/files/report.json', 'getFile', ['report'])
	})

	test('a path parameter before identifier characters', async() => {
		await expectCall('GET', '/codes/abcx', 'getCode', ['abc'])
	})

	test('a path with parentheses', async() => {
		await expectCall('GET', '/search(all)', 'searchAll', [])
	})

	test('a path with a colon', async() => {
		await expectCall('POST', '/jobs:batch', 'batchJobs', [])
	})
})
