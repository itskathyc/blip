// 바로 검색 — 한국어 위키백과 공개 API (키 필요 없음)
const W = 'https://ko.wikipedia.org';
const clean = h => { const t = document.createElement('textarea'); t.innerHTML = h.replace(/<[^>]+>/g, ''); return t.value; };
const page = t => `${W}/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`;

export async function search(q, signal) {
  const r = await fetch(`${W}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=5&format=json&origin=*`, { signal });
  const hits = ((await r.json()).query?.search || []).map(h => ({ title: h.title, text: clean(h.snippet) + '…', url: page(h.title) }));
  let top = null;
  if (hits[0]) {
    const s = await fetch(`${W}/api/rest_v1/page/summary/${encodeURIComponent(hits[0].title)}`, { signal });
    if (s.ok) {
      const j = await s.json();
      if (j.extract) top = { title: j.title, text: j.extract, thumb: j.thumbnail?.source, url: j.content_urls?.desktop?.page || page(j.title) };
    }
  }
  return { top, hits: top ? hits.slice(1) : hits };
}

export const more = q => [
  { label: '네이버 뉴스', url: `https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(q)}` },
  { label: '구글', url: `https://www.google.com/search?q=${encodeURIComponent(q)}` },
];

// 사물 → 정보 + 구매처 (같은 상품이 아니라 '비슷한 상품' 검색 링크)
const STORES = [
  { badge: 'N', color: '#03c75a', name: '네이버쇼핑', url: q => `https://search.shopping.naver.com/search/all?query=${q}` },
  { badge: 'M', color: '#111', name: '무신사', url: q => `https://www.musinsa.com/search/goods?keyword=${q}` },
  { badge: '29', color: '#ff4800', name: '29CM', url: q => `https://search.29cm.co.kr/?keyword=${q}` },
  { badge: 'W', color: '#222', name: 'W컨셉', url: q => `https://display.wconcept.co.kr/search?keyword=${q}` },
  { badge: 'G', color: '#4285f4', name: 'Google 쇼핑', url: q => `https://www.google.com/search?tbm=shop&q=${q}` },
];
export function objectSuggest({ label, query, desc, thumb }) {
  const q = encodeURIComponent(query || label);
  return [
    desc && { key: 'info', top: true, thumb, title: label, text: desc },
    ...STORES.map(s => ({ key: s.name, badge: s.badge, color: s.color, title: `${s.name} · ${query || label}`, text: '비슷한 상품 모아보기', url: s.url(q) })),
  ].filter(Boolean);
}
