import { promises as fs } from 'fs'
import path from 'path'
import { exec } from 'child_process'
import { RunningServer, ServerConformanceDriver, ServerConformanceSuite, startServerProcess } from '@openapi-generator-plus/server-conformance'

/** The directory that holds the driver sources. */
const SOURCES_PATH = path.join(__dirname, '..', '..', '..', 'conformance')

/** The directory in the generated project that the driver sources go into. */
const TARGET_DIRECTORY = path.join('src', 'conformance')

/**
 * The dependencies that the harness needs beyond those of the generated project.
 * An application gives the generated API a cookie parser and session support in
 * the same way.
 */
const HARNESS_DEPENDENCIES = {
	dependencies: { 'cookie-parser': '^1.4.7', 'express-session': '^1.19.0' },
	devDependencies: { '@types/cookie-parser': '^1.4.10', '@types/express-session': '^1.19.0' },
}

/** Run `command` in `cwd`, and reject with its output when it fails. */
function run(command: string, cwd: string): Promise<void> {
	return new Promise((resolve, reject) => {
		exec(command, { cwd, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
			if (error) {
				reject(new Error(`${command} exited with code ${error.code ?? 'unknown'} in ${cwd}:\n${stdout}\n${stderr}`))
			} else {
				resolve()
			}
		})
	})
}

/**
 * The server conformance driver for this generator.
 *
 * The driver copies a harness and the implementation of the suite into the
 * generated project, so the project's own compiler checks the implementation
 * against the generated types. The harness serves the generated API on an
 * Express app with the usual body parsers, a cookie parser and Passport.
 */
export const EXPRESS_PASSPORT_DRIVER: ServerConformanceDriver = {
	name: 'express-passport',

	async install(basePath: string, suite: ServerConformanceSuite): Promise<void> {
		const target = path.join(basePath, TARGET_DIRECTORY)
		await fs.mkdir(target, { recursive: true })
		await fs.copyFile(path.join(SOURCES_PATH, 'harness.ts'), path.join(target, 'harness.ts'))
		await fs.copyFile(path.join(SOURCES_PATH, `${suite.id}.ts`), path.join(target, `${suite.id}.ts`))

		const packagePath = path.join(basePath, 'package.json')
		const packageJson = JSON.parse(await fs.readFile(packagePath, 'utf-8'))
		packageJson.dependencies = { ...packageJson.dependencies, ...HARNESS_DEPENDENCIES.dependencies }
		packageJson.devDependencies = { ...packageJson.devDependencies, ...HARNESS_DEPENDENCIES.devDependencies }
		await fs.writeFile(packagePath, JSON.stringify(packageJson, undefined, '\t'))
	},

	async start(basePath: string, suite: ServerConformanceSuite, port: number): Promise<RunningServer> {
		/* Installing the project also builds it, with its prepare script */
		await run('pnpm install 2>&1', basePath)
		return startServerProcess(`exec node ${path.join('dist', 'conformance', `${suite.id}.js`)} ${port}`, basePath)
	},
}
