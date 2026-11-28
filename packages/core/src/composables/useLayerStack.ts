import {
  computed,
  inject,
  onBeforeUnmount,
  readonly,
  ref,
  unref,
  watch,
  type CSSProperties,
  type InjectionKey,
  type MaybeRef,
  type Ref
} from 'vue'
import { useYokConfig } from '../components/config-provider/context'

export type YLayerType = 'floating' | 'overlay' | 'toast'

interface UseLayerStackOptions {
  open: Ref<boolean>
  type?: MaybeRef<YLayerType>
  elements?: Array<Ref<HTMLElement | null>>
  baseZIndex?: MaybeRef<number>
  zIndexToken?: 'modal' | 'drawer' | 'tooltip'
}

interface LayerStackEntry {
  id: number
  order: number
  type: YLayerType
  elements: Array<Ref<HTMLElement | null>>
  zIndex: number
}

const layerZIndexOffset: Record<YLayerType, number> = {
  floating: 100,
  overlay: 1000,
  toast: 2000
}

export interface YLayerStackManager {
  activeLayers: Ref<LayerStackEntry[]>
  nextLayerId: () => number
  nextLayerOrder: () => number
}

export const yokLayerStackInjectionKey: InjectionKey<YLayerStackManager> = Symbol('yok-layer-stack')

export function createYokLayerStackManager(): YLayerStackManager {
  const activeLayers = ref<LayerStackEntry[]>([])
  let layerIdSeed = 0
  let layerOrderSeed = 0

  return {
    activeLayers,
    nextLayerId: () => layerIdSeed += 1,
    nextLayerOrder: () => layerOrderSeed += 1
  }
}

// Components used without YConfigProvider retain a shared client-side stack.
// An explicit provider creates an application-scoped manager for SSR and multi-app isolation.
const fallbackLayerStackManager = createYokLayerStackManager()

export function useYokLayerStackManager() {
  return inject(yokLayerStackInjectionKey, fallbackLayerStackManager)
}

function containsEventTarget(element: HTMLElement | null, target: EventTarget | null) {
  return Boolean(element && target instanceof Node && element.contains(target))
}

function isTargetInsideLayer(entry: LayerStackEntry, target: EventTarget | null) {
  return entry.elements.some((element) => containsEventTarget(element.value, target))
}

function isTargetInsideHigherLayerInManager(
  manager: YLayerStackManager,
  layerId: number,
  target: EventTarget | null
) {
  const currentLayer = manager.activeLayers.value.find((entry) => entry.id === layerId)

  if (!currentLayer) {
    return false
  }

  return manager.activeLayers.value.some((entry) => {
    return entry.order > currentLayer.order && isTargetInsideLayer(entry, target)
  })
}

export function isTargetInsideHigherLayer(layerId: number, target: EventTarget | null) {
  return isTargetInsideHigherLayerInManager(fallbackLayerStackManager, layerId, target)
}

export function useLayerStack(options: UseLayerStackOptions) {
  const config = useYokConfig()
  const manager = useYokLayerStackManager()
  const layerId = manager.nextLayerId()
  const zIndex = ref<number>()
  const type = computed(() => unref(options.type ?? 'floating'))
  const baseZIndex = computed(() => {
    if (options.baseZIndex !== undefined) return unref(options.baseZIndex)
    const token = options.zIndexToken ?? (type.value === 'overlay' ? 'modal' : type.value)
    const value = Number(config.themeVariables.value[`--yok-primitive-z-index-${token}`])
    return Number.isFinite(value) ? value : config.zIndex.value + layerZIndexOffset[type.value]
  })

  function activate() {
    if (manager.activeLayers.value.some((entry) => entry.id === layerId)) {
      return
    }

    const order = manager.nextLayerOrder()
    const entry: LayerStackEntry = {
      id: layerId,
      order,
      type: type.value,
      elements: options.elements ?? [],
      zIndex: baseZIndex.value + order
    }

    manager.activeLayers.value = [...manager.activeLayers.value, entry]
    zIndex.value = entry.zIndex
  }

  function syncActiveEntry() {
    const entry = manager.activeLayers.value.find((candidate) => candidate.id === layerId)

    if (!entry) {
      return
    }

    const nextEntry: LayerStackEntry = {
      ...entry,
      type: type.value,
      zIndex: baseZIndex.value + entry.order
    }

    manager.activeLayers.value = manager.activeLayers.value.map((candidate) =>
      candidate.id === layerId ? nextEntry : candidate
    )
    zIndex.value = nextEntry.zIndex
  }

  function deactivate() {
    if (!manager.activeLayers.value.some((entry) => entry.id === layerId)) {
      return
    }

    manager.activeLayers.value = manager.activeLayers.value.filter((entry) => entry.id !== layerId)
    zIndex.value = undefined
  }

  watch(options.open, (open) => {
    if (open) {
      activate()
      return
    }

    deactivate()
  }, { immediate: true })

  watch(() => options.open.value ? [type.value, baseZIndex.value] : undefined, syncActiveEntry)

  onBeforeUnmount(deactivate)

  const isTopLayer = computed(() => {
    const sortedLayers = [...manager.activeLayers.value].sort((left, right) => left.order - right.order)

    return sortedLayers[sortedLayers.length - 1]?.id === layerId
  })
  const layerStyle = computed<CSSProperties>(() => zIndex.value ? { zIndex: zIndex.value } : {})

  return {
    layerId,
    zIndex: readonly(zIndex),
    isTopLayer,
    layerStyle,
    isTargetInsideHigherLayer: (target: EventTarget | null) =>
      isTargetInsideHigherLayerInManager(manager, layerId, target)
  }
}
