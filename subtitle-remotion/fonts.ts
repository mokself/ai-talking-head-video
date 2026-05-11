export interface BuiltInFont {
  name: string
  fontFamily: string
  url: string
}

export const BUILTIN_FONTS: BuiltInFont[] = [
  {
    name: '得意黑',
    fontFamily: 'SmileySans',
    url: '/fonts/SmileySans-Oblique-3.otf',
  },
  {
    name: '思源黑体',
    fontFamily: 'SourceHanSans',
    url: '/fonts/SourceHanSansSC-Regular-2.otf',
  },
  {
    name: '鼎猎宋刻体',
    fontFamily: 'dingliesong',
    url: '/fonts/dingliesongtypeface20241217-2.ttf',
  }
]

const SYSTEM_FONTS = [
  { name: '无衬线', value: 'sans-serif' },
  { name: '衬线', value: 'serif' },
  { name: '等宽', value: 'monospace' },
  { name: '手写', value: 'cursive' },
]

export function getAllFontOptions() {
  return [
    ...SYSTEM_FONTS,
    ...BUILTIN_FONTS.map((f) => ({ name: f.name, value: f.fontFamily })),
  ]
}
