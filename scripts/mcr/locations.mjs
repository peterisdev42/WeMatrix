import { join } from 'node:path'
import { root } from './canonical.mjs'

export const generatedDir = join(root, 'src/mcr/generated')
export const files = ['sdk-base.json', 'sdk-metadata.json', 'sdk-diagnostics.json', 'pilot-sources.json']
export const baselineFile = join(root, 'scripts/mcr/baseline/sdk-reviewed.json')
