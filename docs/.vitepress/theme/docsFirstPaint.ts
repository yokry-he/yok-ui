import { colors } from './firstPaintColors'
// VitePress 配置在打包入口别名生效之前加载，直接读取工作区主题源码以支持干净安装。
import {
  compileThemeDraft, createDefaultThemeDraft, createLegacyVariableAliases, getThemeFamily, migrateThemeV1,
  resolveLegacyThemeName, themeFamilies, yokCandy, yokClean, yokForest, yokInk, yokLavender, yokLight,
  yokMint, yokOcean, yokPeach, yokSakura, yokSlate, yokSunrise,
  type YokThemeDraft, type YokThemeName, type YokThemeTokens
} from '../../../packages/themes/src'

const modes = ['light', 'dark', 'high-contrast'] as const
const legacy: Record<YokThemeName, YokThemeTokens> = {
  'yok-light': yokLight, 'yok-clean': yokClean, 'yok-candy': yokCandy, 'yok-mint': yokMint,
  'yok-ocean': yokOcean, 'yok-sakura': yokSakura, 'yok-lavender': yokLavender, 'yok-sunrise': yokSunrise,
  'yok-forest': yokForest, 'yok-ink': yokInk, 'yok-peach': yokPeach, 'yok-slate': yokSlate
}

function palette(draft: YokThemeDraft) {
  const theme = compileThemeDraft(draft, getThemeFamily(draft.family))
  return colors.map(name => theme.variables[name])
}

/** 只把编译出的关键颜色表传入 head；用户存储只能选择已知家族、模式和皮肤的索引。 */
export function createDocsFirstPaintScript(): string {
  const names = themeFamilies.map(family => family.id)
  const presets = themeFamilies.map(family => modes.map(mode => palette({
    ...createDefaultThemeDraft(), family: family.id, mode
  })))
  const skins = (Object.keys(legacy) as YokThemeName[]).map(name => {
    const selection = resolveLegacyThemeName(name)
    return [name, names.indexOf(selection.family), modes.indexOf(selection.mode), palette(migrateThemeV1(legacy[name], name))]
  })
  const aliases = Object.entries(createLegacyVariableAliases()).filter(([, value]) => colors.includes(value.slice(4, -1)))
  const tables = JSON.stringify({ names, modes, presets, skins, colors, aliases }).replace(/</g, '\\u003c')
  // 保持脚本自包含。若依赖被打包的函数的 toString()，压缩器可能改名或引入外部 helper。
  return `(() => {
    const {names,modes,presets,skins,colors,aliases} = ${tables};
    function read(key) {
      try { return JSON.parse(window.localStorage.getItem(key)); }
      catch { return null; }
    }
    let entry = read('yok-ui:docs-preferences:v2');
    if (!entry || (entry.version !== 1 && entry.version !== 2)) {
      const previous = read('yok-ui:docs-preferences:v1');
      entry = previous && previous.version === 1 ? previous : {};
    }
    const v1 = entry.version === 1;
    let family = names.indexOf(entry.family);
    const skin = skins.find(item => item[0] === (v1 ? entry.theme : entry.legacyTheme));
    if (v1 && skin) family = skin[1];
    if (family < 0) family = 0;
    const selected = v1 ? entry.colorMode : entry.mode;
    let mode = modes.indexOf(selected);
    if (v1 && mode === 2) mode = -1;
    if (mode < 0) {
      const systemDark = !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      mode = (v1 && selected !== 'system' && skin?.[2] === 1) || systemDark ? 1 : 0;
    }
    const values = skin && skin[1] === family && skin[2] === mode ? skin[3] : presets[family][mode];
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 1);
    const style = document.createElement('style');
    style.id = 'yok-docs-first-paint';
    document.head.appendChild(style);
    const sheet = style.sheet;
    if (!sheet) return;
    const index = sheet.insertRule(':root, .docs-theme-scope {}', 0);
    const rule = sheet.cssRules[index].style;
    rule.setProperty('color-scheme', mode === 1 ? 'dark' : 'light', 'important');
    const cache = entry.activeGradient && read('yok-ui:gradient-paint:v1');
    const item = Array.isArray(entry.savedGradients) && entry.savedGradients.find(item => item?.name === entry.activeGradient);
    const useCache = item && cache && ['name','seed','style','mode'].every(key => item[key] === cache[key]) && item.mode === selected;
    colors.forEach((name, i) => {
      const cached = useCache && cache.values?.[i];
      rule.setProperty(name, typeof cached === 'string' && /^#[0-9a-f]{6}$/i.test(cached) ? cached : values[i], 'important');
    });
    aliases.forEach(([name, value]) => rule.setProperty(name,value,'important'));
  })();`
}
