import type { InjectionKey } from 'vue'
import type { Registry } from '@/mcr'

export const mcrRegistryKey: InjectionKey<Registry> = Symbol('Matrix Capability Registry')
