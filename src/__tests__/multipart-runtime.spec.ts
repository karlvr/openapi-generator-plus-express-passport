import path from 'path'
import { RuntimeServer, startRuntimeServer } from './runtime/server'

/* The runtime tests need the compiled server, so they do not run when the tests skip compiling */
const describeRuntime = process.env.SKIP_COMPILE ? describe.skip : describe

describeRuntime('multipart requests', () => {
	let server: RuntimeServer

	beforeAll(async() => {
		server = await startRuntimeServer(path.join(__dirname, '..', '..', '__tests__', 'runtime', 'multipart-parts.yml'))
	})

	afterAll(async() => {
		await server?.close()
	})

	beforeEach(() => {
		server.calls.length = 0
	})

	async function post(urlPath: string, body: FormData | string, contentType?: string): Promise<Response> {
		return fetch(`${server.baseUrl}${urlPath}`, {
			method: 'POST',
			body,
			headers: contentType ? { 'Content-Type': contentType } : undefined,
		})
	}

	function onlyRequest(): Record<string, unknown> {
		expect(server.calls).toHaveLength(1)
		return server.calls[0].args[0] as Record<string, unknown>
	}

	test('text parts become the types of their schemas', async() => {
		const form = new FormData()
		form.append('title', 'Hello')
		form.append('count', '3')
		form.append('ratio', '1.5')
		form.append('enabled', 'true')
		form.append('tags', 'a')
		form.append('tags', 'b')
		form.append('sizes', '7')
		form.append('sizes', '8')
		form.append('info', JSON.stringify({ name: 'Info', size: 9 }))

		const response = await post('/text', form)
		expect(response.status).toBe(204)
		expect(onlyRequest()).toEqual({
			title: 'Hello',
			count: 3,
			ratio: 1.5,
			enabled: true,
			tags: ['a', 'b'],
			sizes: [7, 8],
			info: { name: 'Info', size: 9 },
		})
	})

	test('a single part for an array becomes an array', async() => {
		const form = new FormData()
		form.append('title', 'Hello')
		form.append('tags', 'a')
		form.append('sizes', '7')

		const response = await post('/text', form)
		expect(response.status).toBe(204)
		expect(onlyRequest()).toMatchObject({ tags: ['a'], sizes: [7] })
	})

	test('a part that the request does not include stays absent', async() => {
		const form = new FormData()
		form.append('title', 'Hello')

		const response = await post('/text', form)
		expect(response.status).toBe(204)
		const request = onlyRequest()
		expect(request.title).toBe('Hello')
		expect(request.count).toBeUndefined()
		expect(request.info).toBeUndefined()
	})

	test('a part that is not a number fails validation', async() => {
		const form = new FormData()
		form.append('title', 'Hello')
		form.append('count', 'three')

		const response = await post('/text', form)
		expect(response.status).toBe(400)
		expect(server.calls).toHaveLength(0)
	})

	test('a part that is not valid JSON fails validation', async() => {
		const form = new FormData()
		form.append('title', 'Hello')
		form.append('info', '{')

		const response = await post('/text', form)
		expect(response.status).toBe(400)
		expect(server.calls).toHaveLength(0)
	})

	test('a file sent to an operation without file parts fails', async() => {
		const form = new FormData()
		form.append('title', 'Hello')
		form.append('upload', new Blob(['data']), 'data.txt')

		const response = await post('/text', form)
		expect(response.status).toBe(400)
		expect(await response.text()).toContain('upload')
		expect(server.calls).toHaveLength(0)
	})

	test('a part with a JSON encoding is parsed as JSON', async() => {
		const form = new FormData()
		form.append('labels', JSON.stringify(['x', 'y']))

		const response = await post('/encoded', form)
		expect(response.status).toBe(204)
		expect(onlyRequest()).toEqual({ labels: ['x', 'y'] })
	})

	test('file parts and text parts arrive together', async() => {
		const form = new FormData()
		form.append('count', '2')
		form.append('file', new Blob(['hello'], { type: 'text/plain' }), 'hello.txt')
		form.append('attachments', new Blob(['one']), 'one.bin')

		const response = await post('/upload', form)
		expect(response.status).toBe(204)
		const request = onlyRequest() as { count: number; file: { value: Express.Multer.File }; attachments: { value: Express.Multer.File }[] }
		expect(request.count).toBe(2)
		expect(request.file.value.originalname).toBe('hello.txt')
		expect(request.file.value.mimetype).toBe('text/plain')
		expect(request.file.value.buffer.toString()).toBe('hello')
		expect(request.attachments.map(part => part.value.originalname)).toEqual(['one.bin'])
	})

	test('too many files for a part fail', async() => {
		const form = new FormData()
		form.append('file', new Blob(['hello']), 'hello.txt')
		for (const name of ['one', 'two', 'three']) {
			form.append('attachments', new Blob([name]), `${name}.bin`)
		}

		const response = await post('/upload', form)
		expect(response.status).toBe(400)
		expect(server.calls).toHaveLength(0)
	})

	test('a JSON request to an operation with a multipart content', async() => {
		const response = await post('/variants', JSON.stringify({ name: 'Info', size: 4 }), 'application/json')
		expect(response.status).toBe(204)
		expect(onlyRequest()).toEqual({ name: 'Info', size: 4 })
	})

	test('a multipart request to an operation with a JSON content', async() => {
		const form = new FormData()
		form.append('info', JSON.stringify({ name: 'Info' }))
		form.append('file', new Blob(['hello']), 'hello.txt')

		const response = await post('/variants', form)
		expect(response.status).toBe(204)
		const request = onlyRequest() as { info: unknown; file: { value: Express.Multer.File } }
		expect(request.info).toEqual({ name: 'Info' })
		expect(request.file.value.originalname).toBe('hello.txt')
	})
})
