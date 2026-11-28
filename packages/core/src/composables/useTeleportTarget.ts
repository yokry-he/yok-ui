import { computed, inject, onMounted, ref, type InjectionKey, type Ref } from 'vue'

export type YTeleportTarget = string | HTMLElement
export const yokTeleportTargetInjectionKey: InjectionKey<Ref<HTMLElement | null>> = Symbol('yok-teleport-target')

/** 控件原先内联的浮层可传 null；最近 Provider 的 Portal 挂载后会自动接管。 */
export function useYokTeleportTarget(
  explicit?: () => YTeleportTarget | undefined,
  fallback: YTeleportTarget | null = 'body'
) {
  const providerTarget = inject(yokTeleportTargetInjectionKey, null)
  const mounted = ref(false)
  onMounted(() => { mounted.value = true })
  // 异步子树水合时祖先 Portal 可能已就绪。该子树仍须先接管 SSR 内联节点。
  return computed(() => {
    const requested = explicit?.()
    if (requested !== undefined) return requested
    if (!providerTarget) return fallback
    return mounted.value ? providerTarget.value : null
  })
}
