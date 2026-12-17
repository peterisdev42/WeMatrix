export function acceptsFile(file: File, accept?: string): boolean {
    const patterns =
        accept
            ?.toLowerCase()
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean) ?? []
    if (!patterns.length) return true
    const name = file.name.toLowerCase()
    const type = file.type.toLowerCase()
    return patterns.some((pattern) => {
        if (pattern.startsWith('.')) return name.endsWith(pattern)
        if (pattern.endsWith('/*')) return type.startsWith(pattern.slice(0, -1))
        return type === pattern
    })
}
