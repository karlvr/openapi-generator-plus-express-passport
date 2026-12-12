import { runServerConformanceTests, SUITES } from '@openapi-generator-plus/server-conformance'
import createGenerator from '..'
import { DEFAULT_CONFIG } from './common'
import { EXPRESS_PASSPORT_DRIVER } from './conformance/driver'

/** The reason that the server fails a form body case. */
const RAW_FORM = 'the implementation receives the raw form fields, not the model'

/** The cases that fail with this generator, each with the reason. Remove an entry with its fix. */
const KNOWN_DEFECTS: Record<string, string> = {
	'query-object-deep': 'the server does not convert the properties of a deep object parameter to their types',
	'query-object-no-explode': 'the server does not read a form object parameter that does not explode',
	'form-scalars': RAW_FORM,
	'form-nullable': RAW_FORM,
	'form-arrays': RAW_FORM,
	'form-objects': RAW_FORM,
	'body-shared-form': RAW_FORM,
}

for (const suite of SUITES) {
	runServerConformanceTests({
		createGenerator,
		driver: EXPRESS_PASSPORT_DRIVER,
		config: DEFAULT_CONFIG,
		suite,
		knownDefects: KNOWN_DEFECTS,
	})
}
