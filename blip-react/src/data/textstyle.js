// 텍스트 꾸밈: 폰트 10가지(전부 시스템 폰트 — 내려받지 않음) + 스타일 필드 → CSS
//   필드: font, align, size, color, bold, italic, under(밑줄), hl(형광펜)
export const FONTS = [
  ['기본', '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif'],
  ['명조', '"AppleMyungjo", "Nanum Myeongjo", "Noto Serif KR", serif'],
  ['세리프', 'Georgia, "Times New Roman", serif'],
  ['고정폭', '"SF Mono", Menlo, monospace'],
  ['타자기', '"American Typewriter", "Courier New", monospace'],
  ['둥근', '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif'],
  ['필기', '"Savoye LET", "Snell Roundhand", "Apple Chancery", cursive'],
  ['좁은', '"Arial Narrow", "Helvetica Neue", sans-serif'],
  ['또박', '"Avenir Next", Futura, sans-serif'],
  ['굵직', '"Arial Black", Impact, sans-serif']
];
export const COLORS = ['#1d1d1f', '#6e6e73', '#0a84ff', '#e2483d', '#ff9f0a', '#30b158'];
export const styleOf = ins => ({
  fontFamily: ins.font || FONTS[0][1],
  textAlign: ins.align || 'left',
  fontSize: ins.size || 15,
  color: ins.color || '#1d1d1f',
  fontWeight: ins.bold ? 800 : undefined,
  fontStyle: ins.italic ? 'italic' : undefined,
  textDecoration: ins.under ? 'underline' : undefined,
  background: ins.hl ? '#fff3a6' : undefined,
  boxDecorationBreak: ins.hl ? 'clone' : undefined
});
