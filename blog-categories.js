import './blog-categories.css';

// Blog posts remain in blog/index.html. Assign each .blog-card a category ID
// with data-blog-category when adding a post; parent counts include children.
export const serviceBlogTopics = {
  "oil": [
    "엔진오일 관련 글",
    "교환 시기와 오일 관리, 기본점검 정보를 한곳에서 확인하세요.",
    [
      "engine-oil"
    ]
  ],
  "aircon": [
    "에어컨 관련 글",
    "에어컨 사용과 관리 방법, 점검이 필요한 증상을 한곳에서 확인하세요.",
    [
      "aircon"
    ]
  ],
  "battery": [
    "배터리 관련 글",
    "배터리 관리와 방전 증상, 교체 시기 정보를 한곳에서 확인하세요.",
    [
      "battery"
    ]
  ],
  "brake": [
    "브레이크·하체 관련 글",
    "제동 소음과 떨림, 브레이크와 하체 점검 정보를 한곳에서 확인하세요.",
    [
      "brake",
      "noise"
    ]
  ],
  "basic": [
    "소모품 점검 관련 글",
    "냉각수와 필터, 와이퍼 등 소모품 관리와 기본점검 정보를 한곳에서 확인하세요.",
    [
      "engine",
      "engine-oil",
      "seasonal-check",
      "care-tips"
    ]
  ],
  "emissions": [
    "매연·배출가스 관련 글",
    "매연 점검과 검사 불합격 후 진행 절차, 전문정비 정보를 한곳에서 확인하세요.",
    [
      "emissions"
    ]
  ],
  "wheel-alignment": [
    "휠 얼라인먼트 관련 글",
    "차량 쏠림과 편마모, 바퀴 정렬 등 타이어 점검 정보를 한곳에서 확인하세요.",
    [
      "tire"
    ]
  ],
  "electric-vehicle": [
    "전기차·하이브리드 관련 글",
    "감속기의 역할과 관리 방법, 하이브리드 배터리 점검 등 관련 정보를 한곳에서 확인하세요.",
    [
      "ev-hybrid"
    ]
  ],
  "lpg": [
    "LPG 차량관리 관련 글",
    "LPG 연료필터와 차량 관리, 점검이 필요한 증상을 한곳에서 확인하세요.",
    [
      "lpg-lpi"
    ]
  ],
  "transmission-oil": [
    "미션오일 관련 글",
    "미션오일 관리와 교환 방법, 점검 시기 정보를 한곳에서 확인하세요.",
    [
      "transmission-oil"
    ]
  ],
  "tire": [
    "타이어 관련 글",
    "공기압과 마모, 교체 시기 등 타이어 관리 정보를 한곳에서 확인하세요.",
    [
      "tire"
    ]
  ],
  "diagnostics": [
    "차량 이상 증상 관련 글",
    "경고등과 시동 불량, 소음과 진동 등 이상 증상에 관한 정보를 한곳에서 확인하세요.",
    [
      "noise",
      "electrical",
      "engine",
      "battery",
      "ev-hybrid",
      "lpg-lpi",
      "brake",
      "transmission-oil"
    ]
  ]
};

export const blogCategories = [
  { id: 'all', label: '전체보기' },
  { id: 'notice', label: '공지사항' },
  { id: 'repair', label: '차량정비', children: [
    ['engine-oil', '엔진오일'], ['transmission-oil', '밋션오일'],
    ['brake', '브레이크'], ['noise', '자동차소음'], ['lpg-lpi', 'LPG/LPI차량'],
    ['ev-hybrid', '전기차·하이브리드'], ['engine', '엔진관리'], ['electrical', '전장관리'],
  ] },
  { id: 'care', label: '자동차관리', children: [
    ['aircon', '에어컨'], ['battery', '배터리'], ['tire', '타이어'],
    ['seasonal-check', '계절점검'], ['care-tips', '자동차관리 상식'],
  ] },
  { id: 'emissions', label: '검사불합격/배출가스' },
];

export function initBlogCategories() {
  const list = document.querySelector('.blog-list');
  if (!list) return;
  const cards = [...list.querySelectorAll('.blog-card')];
  const layout = document.createElement('div');
  layout.className = 'wrap blog-layout';
  list.before(layout);
  list.classList.remove('wrap');
  const sidebar = document.createElement('aside');
  sidebar.className = 'blog-categories';
  sidebar.innerHTML = `<button class="blog-category-toggle" type="button" aria-expanded="false" aria-controls="blog-category-nav">카테고리 <span>전체보기</span><b aria-hidden="true">⌄</b></button><h2>카테고리</h2><nav id="blog-category-nav" aria-label="블로그 카테고리"><ul></ul></nav>`;
  layout.append(sidebar, list);
  const matches = (card, id) => {
    const service = id.startsWith('service:') ? serviceBlogTopics[id.slice(8)] : null;
    if (service) return service[2].includes(card.dataset.blogCategory) || (card.dataset.blogServices || '').split(/\s+/).includes(id.slice(8));
    const group = blogCategories.find(category => category.id === id);
    return id === 'all' || card.dataset.blogCategory === id ||
      !!group?.children?.some(([child]) => child === card.dataset.blogCategory);
  };
  const menu = sidebar.querySelector('ul');
  const item = (id, label) => `<button type="button" data-category="${id}" aria-pressed="${id === 'all'}"><span>${label}</span><small>${cards.filter(card => matches(card, id)).length}</small></button>`;
  menu.innerHTML = blogCategories.map(category => `<li>${item(category.id, category.label)}${category.children ? `<ul>${category.children.map(([id, label]) => `<li>${item(id, label)}</li>`).join('')}</ul>` : ''}</li>`).join('');
  const status = document.createElement('p');
  status.className = 'blog-filter-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  list.prepend(status);
  const empty = document.createElement('p');
  empty.className = 'blog-empty';
  empty.textContent = '등록된 글이 없습니다.';
  empty.hidden = true;
  list.append(empty);
  const toggle = sidebar.querySelector('.blog-category-toggle');
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true')));
  function select(id, label) {
    let count = 0;
    cards.forEach(card => { card.hidden = !matches(card, id); if (!card.hidden) count++; });
    menu.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === id)));
    status.textContent = `${label} · ${count}개의 글`;
    empty.hidden = count !== 0;
    toggle.querySelector('span').textContent = label;
  }
  menu.addEventListener('click', event => {
    const button = event.target.closest('button[data-category]');
    if (button) select(button.dataset.category, button.querySelector('span').textContent);
  });
  const requested = new URLSearchParams(window.location.search).get('category');
  const initial = [...menu.querySelectorAll('button[data-category]')].find(button => button.dataset.category === requested);
  const service = new URLSearchParams(window.location.search).get('service');
  const topic = serviceBlogTopics[service];
  select(topic ? `service:${service}` : initial ? requested : 'all', topic ? topic[0] : initial ? initial.querySelector('span').textContent : '전체보기');
}
