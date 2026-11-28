import { useYokConfig } from '@yok-ui/core'

export type YokAdminCommonKey =
  | 'common.cancel'
  | 'common.clear'
  | 'common.confirm'
  | 'common.delete'
  | 'common.loading'
  | 'common.noData'
  | 'common.remove'
  | 'common.reset'
  | 'common.retry'
  | 'common.save'
  | 'common.search'
  | 'common.submit'

export function useAdminLocale() {
  const yokConfig = useYokConfig()

  function commonText(override: string | undefined, key: YokAdminCommonKey) {
    return override ?? yokConfig.t(key)
  }

  function adminText(override: string | undefined, fallback: string) {
    return override ?? fallback
  }

  return {
    adminText,
    commonText
  }
}
