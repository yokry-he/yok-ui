import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'
import { useI18n, type UseI18nOptions } from 'vue-i18n'
import {
  resolveYokLocale,
  type YokLocale,
  type YokLocaleMessages
} from '@yok-ui/core'

export type YokLocaleMessageOverrides = Readonly<Record<string, YokLocaleMessages>>

export interface CreateYokVueI18nLocaleOptions {
  messages?: YokLocaleMessageOverrides
}

export interface UseYokVueI18nOptions extends CreateYokVueI18nLocaleOptions {
  vueI18n?: UseI18nOptions
}

/**
 * 将 Vue I18n 的响应式 locale 转换为 YConfigProvider 可直接使用的语言包。
 */
export function createYokVueI18nLocale(
  locale: MaybeRefOrGetter<string>,
  options: CreateYokVueI18nLocaleOptions = {}
): ComputedRef<YokLocale> {
  return computed(() => {
    const requestedLocale = toValue(locale)
    const baseLocale = resolveYokLocale(requestedLocale)
    const messageOverrides = options.messages?.[requestedLocale]
      ?? options.messages?.[baseLocale.name]

    if (!messageOverrides) {
      return baseLocale
    }

    return Object.freeze({
      ...baseLocale,
      messages: Object.freeze({
        ...baseLocale.messages,
        ...messageOverrides
      })
    })
  })
}

/**
 * 在已经安装 Vue I18n 的应用中读取当前 Composer，并同步给 Yok UI。
 */
export function useYokVueI18n(
  options: UseYokVueI18nOptions = {}
): ComputedRef<YokLocale> {
  const composer = useI18n(options.vueI18n)

  return createYokVueI18nLocale(composer.locale, options)
}
