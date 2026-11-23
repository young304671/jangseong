const imagePath = '/images/blog/lpg-fuel-filter/';

export const k5LpgFilterCase = {
  category: 'repair-case',
  slug: 'k5-lpg-fuel-filter',
  title: '239,600km 주행한 K5, LPG 연료필터 2종 교환',
  summary: '239,600km를 주행한 K5의 LPG 충전구(주입구) 필터와 연료탱크 측 연료필터를 함께 교환했습니다.',
  thumbnail_url: '/board-images/k5-lpg-filter-cover.webp',
  images: ['image-1.webp', 'image-3.webp', 'image-4.webp', 'image-6.webp'].map(name => imagePath + name),
  content: [
    '## 차량 및 작업 내용',
    '주행거리 239,600km인 K5 LPG 차량입니다. 이번 작업에서는 충전구(주입구) 필터와 연료탱크 측 연료필터, 두 가지 필터를 함께 교환했습니다.',
    '## LPG 필터 2종 교환',
    '충전구 쪽 필터와 연료 공급 쪽 필터는 장착 위치가 다릅니다. 이번 차량은 두 필터를 각각 탈거한 뒤 새 필터로 교환했습니다. 작업 현장과 신품·탈거품 비교 사진을 아래에 담았습니다.',
  ].join('\n\n'),
};
