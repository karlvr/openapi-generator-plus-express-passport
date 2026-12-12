import path from 'path'
import { AddressInfo } from 'net'
import { Server } from 'http'
import { testGenerate } from '@openapi-generator-plus/generator-common/dist/testing'
import { compile, prepare, DEFAULT_CONFIG } from '../common'

/**
 * A call that the generated server made to the API implementation.
 */
export interface ImplementationCall {
	/** The name of the API group. */
	group: string
	/** The name of the operation. */
	operation: string
	/** The arguments that the server passed to the operation. */
	args: unknown[]
}

/**
 * A generated server that runs on a local port, with an API implementation that records each call.
 *
 * Use this to send real HTTP requests to a server that the generator made from a specification,
 * and to check what the server passed to the implementation.
 */
export interface RuntimeServer {
	/** The URL of the server, without a trailing slash. */
	baseUrl: string
	/** The calls to the API implementation, in the order that the server made them. */
	calls: ImplementationCall[]
	/** Stops the server. */
	close(): Promise<void>
}

/**
 * Generates and compiles a server from the specification at `specPath`, then starts it.
 *
 * Every operation of the implementation records its call and returns `response`.
 */
export async function startRuntimeServer(specPath: string, response: unknown = { status: 204 }): Promise<RuntimeServer> {
	const testName = `runtime-${path.basename(specPath)}`
	const result = await prepare(specPath, {
		...DEFAULT_CONFIG,
		npm: {
			name: testName,
		},
	})

	let outputPath: string | undefined
	await testGenerate(result, {
		testName,
		postProcess: async(basePath) => {
			outputPath = basePath
			await compile(basePath)
		},
	})
	if (!outputPath) {
		throw new Error(`The generator did not write ${testName}`)
	}

	/* Load Express from the generated project, so the server and the app share one copy */
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const express = require(path.join(outputPath, 'node_modules', 'express'))
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const api = require(path.join(outputPath, 'dist', 'index.js')).default

	const calls: ImplementationCall[] = []
	const impl = new Proxy({}, {
		get: (_target, group) => new Proxy({}, {
			get: (_target, operation) => async(...args: unknown[]) => {
				calls.push({ group: String(group), operation: String(operation), args })
				return response
			},
		}),
	})

	const app = express()
	app.use(express.json())
	api(app, impl)

	const server: Server = await new Promise(resolve => {
		const server = app.listen(0, '127.0.0.1', () => resolve(server))
	})
	const { port } = server.address() as AddressInfo

	return {
		baseUrl: `http://127.0.0.1:${port}`,
		calls,
		close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())),
	}
}
