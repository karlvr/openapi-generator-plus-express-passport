import { runServerConformanceTests, SUITES } from '@openapi-generator-plus/server-conformance'
import createGenerator from '..'
import { DEFAULT_CONFIG } from './common'
import { EXPRESS_PASSPORT_DRIVER } from './conformance/driver'

/** The reason that the server fails a case with a delimited array parameter. */
const DELIMITED_ARRAY = 'the server does not split a delimited array parameter'

/** The reason that the server fails a form body case. */
const RAW_FORM = 'the implementation receives the raw form fields, not the model'

/** The cases that fail with this generator, each with the reason. Remove an entry with its fix. */
const KNOWN_DEFECTS: Record<string, string> = {
	'query-array-no-explode': DELIMITED_ARRAY,
	'query-arrays-delimited': DELIMITED_ARRAY,
	'query-header-array': DELIMITED_ARRAY,
	'query-delimited-numbers': DELIMITED_ARRAY,
	'query-object-deep': 'the server does not convert the properties of a deep object parameter to their types',
	'query-object-no-explode': 'the server does not read a form object parameter that does not explode',
	'form-scalars': RAW_FORM,
	'form-nullable': RAW_FORM,
	'form-arrays': RAW_FORM,
	'form-objects': RAW_FORM,
	'body-shared-form': RAW_FORM,
	'multipart-json-part': 'the server rejects a JSON part that has a file name',
	'body-unsupported-media-type': 'the server responds with a 400, not a 415, to a content type that the operation does not declare',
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
