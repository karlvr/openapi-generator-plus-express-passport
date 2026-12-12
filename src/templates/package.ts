import { ts, join, when } from '@openapi-generator-plus/template-utils'
import { NpmOptions, TemplateRootContext, DateApproach } from '@openapi-generator-plus/typescript-generator-common'
import { RootContext } from './types'

export function packageJson(ctx: TemplateRootContext & NpmOptions): string {
	const root = ctx as TemplateRootContext & NpmOptions & RootContext

	/* `publishConfig` is appended after the closing `}` of `devDependencies`,
	 * so it can't be on its own line — we precompute either the trailing block
	 * or an empty string and interpolate that mid-line. */
	const publishConfig = ctx.repository ? ts`,
	"publishConfig": {
		"registry": "${ctx.repository}"
	}` : ''

	return ts`
{
	"name": "${ctx.name}",
	${when(ctx.private, '"private": true,')}
	"version": "${ctx.version}",
	"description": "API server for ${ctx.name}",
	"author": "${root.generatorClass}",
	"keywords": [
		"express",
		"passport",
		"typescript",
		"openapi",
		"${ctx.name}"
	],
	"license": "UNLICENSED",
	"main": "./dist/index.js",
	"typings": "./dist/index.d.ts",
	"scripts": {
		"build": "tsc",
		"prepare": "npm run build"
	},
	"dependencies": {
		${join([
			when(root.dateApproach === DateApproach.BlindDate, '"blind-date": "^3.3.0"'),
			'"express": "^5.1.0"',
			'"passport": "^0.7.0"',
			'"multer": "^2.0.2"',
		], ',\n')}
	},
	"devDependencies": {
		"@types/express": "^5.0.3",
		"@types/node": "^22.0.0",
		"@types/passport": "^1.0.17",
		"@types/multer": "^2.0.0",
		"typescript": "^5.9.2"
	}${publishConfig}
}
`
}
