const command = process.argv[2]
try {
    if (command === 'accept' && process.argv.length === 3) {
        const { accept } = await import('./accept.mjs')
        process.exitCode = await accept()
    } else {
        await import('./commands.mjs')
    }
} catch (error) {
    console.log(
        JSON.stringify({
            issues: [{ code: error.code === 'ERR_MODULE_NOT_FOUND' ? 'MISSING_TOOL' : (error.code ?? 'EXCEPTION'), id: command ?? 'cli', detail: error.message }],
        }),
    )
    process.exitCode = 1
}
