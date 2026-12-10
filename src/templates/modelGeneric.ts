import { CodegenObjectSchema, CodegenGeneratorContext } from '@openapi-generator-plus/types'
import { ts, each, className, quoteInvalidIdentifier, maybe, when, join } from '@openapi-generator-plus/template-utils'
import { schemaDocumentation } from './frag/schemaDocumentation'
import { declaredProperties, discriminator } from './frag/discriminator'
import { extendsClause } from './frag/extends'
import { propertyDocumentation } from './frag/propertyDocumentation'
import { modelNestedModels } from './modelNestedModels'

const CONVERT_TO_LITERAL_TYPE = 'convert-to-literal-type'

export function modelGeneric(generatorContext: CodegenGeneratorContext, schema: CodegenObjectSchema): string {
	const name = className(generatorContext.generator(), schema.name)
	const literalType = schema.vendorExtensions?.[CONVERT_TO_LITERAL_TYPE]
	if (literalType !== undefined) {
		return ts`
export type ${name} = ${String(literalType)}
${modelNestedModels(generatorContext, schema)}`
	}

	const parents = schema.parents ?? []
	const implementsList = schema.implements ?? []

	return ts`
${maybe(schemaDocumentation(schema))}
export interface ${name}${when(parents.length > 0 || implementsList.length > 0, () => ` extends ${join([
	each(parents, (p) => extendsClause(schema, p, p.nativeType.parentType), ', '),
	each(implementsList, (i) => extendsClause(schema, i, String(i.nativeType)), ', '),
], ', ')}`)} {
${maybe(discriminator(schema))}
${maybe(schema.additionalProperties, ap => `	[key: string]: ${ap.component.nativeType} | undefined;\n`)}
${maybe(schema.component, c => `	[key: string]: ${c.nativeType};\n`)}
${each(declaredProperties(schema), (p) => ts`
	${maybe(propertyDocumentation({ property: p, memberOf: schema.name, generatorContext }))}
	${p.readOnly ? 'readonly ' : ''}${quoteInvalidIdentifier(generatorContext, p.serializedName)}${p.required ? '' : '?'}: ${p.nativeType.serializedType};`, '\n')}
}
${modelNestedModels(generatorContext, schema)}`
}
