import i18n from '@/plugins/i18n'

export function translate (key: string, values?: Record<string, number | string>): string {
  return values ? i18n.global.t(key, values) : i18n.global.t(key)
}
