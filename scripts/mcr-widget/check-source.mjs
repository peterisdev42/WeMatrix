import { verifyRenderer } from './evidence.mjs'

try {
    verifyRenderer(process.cwd())
} catch (error) {
    console.error(error.message)
    process.exitCode = 1
}
