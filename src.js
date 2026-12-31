import antifreezeCoolantSource from './blog/antifreeze-coolant-guide/index.html?raw';
import snowDayCareSource from './blog/snow-day-car-care/index.html?raw';
import './closures.css';
import { createClosureStore, initClosureNotices } from './closures-client.js';
import engineOilLevelSource from './blog/engine-oil-level-dipstick/index.html?raw';
import engineOilTypesSource from './blog/engine-oil-types-viscosity/index.html?raw';
import evReducerSource from './blog/ev-reducer/index.html?raw';
import instrumentClusterSource from './blog/instrument-cluster-replacement/index.html?raw';
import dieselEmissionsSource from './blog/diesel-emissions/index.html?raw';
import hybrid12vSource from './blog/hybrid-12v-battery/index.html?raw';
import winterCarCheckSource from './blog/winter-car-check/index.html?raw';
import lpgFuelFilterSource from './blog/lpg-fuel-filter/index.html?raw';
import { educationSection } from './education-section.js';
import './education-section.css';
import wheelAlignmentSource from './blog/wheel-alignment/index.html?raw';
import { serviceCatalog, serviceGroups } from './service-catalog.js';
import { visitInfo, visitHours, visitGuidance, locationMap } from './visit-info.js';
import './board.css';
import { boardRoute, renderBoard } from './board-shared.js';
import { getBoardData, initSearch, initHomeBoards, updateBoardMeta } from './board-client.js';
import { adminShell, initAdmin } from './board-admin.js';
import './style.css';
import blogListSource from './blog/index.html?raw';
import { initBlogCategories, serviceBlogTopics } from './blog-categories.js';
import transmissionExchangeSource from './blog/transmission-oil-exchange/index.html?raw';
import winterCoolantSource from './blog/winter-coolant/index.html?raw';
import brakePadDiscSource from './blog/brake-pad-disc-replacement/index.html?raw';
import tireReplacementSource from './blog/tire-replacement/index.html?raw';
import tireWinterPressureSource from './blog/tire-winter-pressure/index.html?raw';
import tireCracksSource from './blog/tire-cracks/index.html?raw';
import airconArticleSource from './blog/aircon-check/index.html?raw';
import batteryArticleSource from './blog/battery-check/index.html?raw';
import oilIntervalSource from './blog/engine-oil-change-interval/index.html?raw';
import oilCheckSource from './blog/engine-oil-basic-check/index.html?raw';
import './blog-article.css';
import blogDetailSource from './blog/summer-check/index.html?raw';
const blogList=()=>blogListSource.match(/<main[\s\S]*?<\/main>/)[0];
const blogDetail=()=>blogDetailSource.match(/<main[\s\S]*?<\/main>/)[0];
import { initBookingForm } from './booking-form.js';
import { RETENTION_TEXT } from './booking-policy.js';

const NAV=[['/','홈'],['/about/','매장 소개'],['/services/','정비 서비스'],['/repair-cases/','정비 사례'],['/car-care/','자동차관리'],['/reviews-faq/','고객후기·FAQ'],['/blog/','블로그'],['/contact/','예약·오시는 길']];
const services=[
 ['oil','엔진오일과 기본점검','윤활 상태와 교환 시기를 확인하고 기본 안전 항목을 함께 살핍니다.','오일 경고등, 엔진 소음, 교환 시기가 궁금할 때','엔진오일 상태 · 누유 · 필터 · 기본 안전 항목'],
 ['tire','타이어 점검과 교체','마모와 공기압을 점검해 안전한 주행을 돕습니다.','편마모, 진동, 공기압 경고등이 켜질 때','마모도 · 공기압 · 손상 · 휠 밸런스'],
 ['battery','배터리 점검과 교체','시동 성능과 충전 상태를 확인해 갑작스러운 방전을 예방합니다.','시동이 약하거나 전조등이 흐려질 때','전압 · 충전 상태 · 단자 부식 · 교체 필요성'],
 ['aircon','자동차 에어컨 점검','냉방 성능과 이상 냄새의 원인을 순서대로 확인합니다.','바람이 미지근하거나 냄새가 날 때','냉방 성능 · 필터 · 냉매 · 작동 상태'],
 ['brake','브레이크와 하체 점검','제동과 주행 안정성에 관계된 부품을 꼼꼼히 살핍니다.','제동 소음, 쏠림, 하체 소음이 있을 때','패드 · 디스크 · 오일 · 서스펜션'],
 ['basic','소모품 점검과 교체','차량 상태와 교환 주기를 보고 꼭 필요한 항목부터 안내합니다.','냉각수, 와이퍼, 필터, 벨트 등 점검이나 교환이 궁금할 때','냉각수 · 필터 · 와이퍼 · 벨트 · 각종 오일류']
];
const faqs=[
 ['정비 비용은 어떻게 안내되나요?','차종, 부품과 차량 상태에 따라 달라질 수 있어 차량 정보를 확인하고 점검한 뒤 안내합니다.'],
 ['예약 없이 방문해도 되나요?','가능 여부는 당일 작업 상황에 따라 달라집니다. 방문 전 전화로 확인해 주세요.'],
 ['정비 시간은 얼마나 걸리나요?','차량 상태와 작업 항목에 따라 다릅니다. 점검 후 예상 시간을 안내합니다.'],
 ['수입차도 정비할 수 있나요?','차종과 작업 항목에 따라 가능 여부가 달라지므로 방문 전에 문의해 주세요.'],
 ['엔진오일 교환 시 기본점검도 하나요?','차량 상태를 함께 살피는 기본점검을 진행하며, 확인 범위는 방문 시 안내합니다.'],
 ['타이어는 어떤 제품을 취급하나요?','장성카센터는 금호타이어 용담점입니다. 차량과 운전 환경에 맞는 제품은 상담 후 안내합니다.'],
 ['정비 전에 견적을 받을 수 있나요?','점검 결과와 필요한 작업을 설명하고 고객 동의를 받은 뒤 정비를 진행합니다.'],
 ['중고타이어도 취급하나요?','중고타이어는 취급하지 않습니다.']
];
const path=location.pathname.replace(/index\.html$/,'');
const contentRoute=boardRoute(path) || (path==='/care-guide/' ? {category:'automotive-care',slug:''} : path==='/cases/' ? {category:'repair-case',slug:''} : null);
const page=path.startsWith('/blog/antifreeze-coolant-guide')?'antifreeze-coolant-guide':path.startsWith('/blog/snow-day-car-care')?'snow-day-car-care':path.startsWith('/blog/engine-oil-level-dipstick')?'engine-oil-level-dipstick':path.startsWith('/blog/engine-oil-types-viscosity')?'engine-oil-types-viscosity':path.startsWith('/blog/ev-reducer')?'ev-reducer':path.startsWith('/blog/instrument-cluster-replacement')?'instrument-cluster-replacement':path.startsWith('/blog/diesel-emissions')?'diesel-emissions':path.startsWith('/blog/hybrid-12v-battery')?'hybrid-12v-battery':path.startsWith('/blog/winter-car-check')?'winter-car-check':path.startsWith('/blog/lpg-fuel-filter')?'lpg-fuel-filter':path.startsWith('/blog/wheel-alignment')?'wheel-alignment':path.startsWith('/blog/transmission-oil-exchange')?'transmission-oil-exchange':path.startsWith('/blog/winter-coolant')?'winter-coolant':path.startsWith('/blog/brake-pad-disc-replacement')?'brake-pad-disc':path.startsWith('/blog/tire-replacement')?'tire-replacement':path.startsWith('/blog/tire-winter-pressure')?'tire-winter-pressure':path.startsWith('/blog/tire-cracks')?'tire-cracks':path.startsWith('/blog/aircon-check')?'aircon-article':path.startsWith('/blog/battery-check')?'battery-article':path.startsWith('/blog/engine-oil-change-interval')?'oil-interval':path.startsWith('/blog/engine-oil-basic-check')?'oil-check':path.startsWith('/blog/summer-check')?'blog-detail':path.startsWith('/blog')?'blog':path.startsWith('/about')?'about':path.startsWith('/services')?'services':path.startsWith('/cases/detail')?'case-detail':path.startsWith('/cases')?'cases':path.startsWith('/care-guide/detail')?'guide-detail':path.startsWith('/care-guide')?'guide':path.startsWith('/reviews-faq')?'reviews':path.startsWith('/contact')?'contact':'home';
// Page metadata is delivered in the initial HTML; board metadata is server-rendered.

const icon=(n)=>`<span class="ico" aria-hidden="true">${n}</span>`;
const placeholder=(label,ratio='16:9')=>`<div class="photo" role="img" aria-label="${label}"><span>${icon('▧')}<b>${label}</b><small>권장 비율 ${ratio} · 차량번호와 고객 얼굴 비노출</small></span></div>`;
const button=(label,href='/contact/',kind='primary')=>`<a class="btn ${kind}" href="${href}">${label}<span aria-hidden="true">→</span></a>`;
function header(){return `<a class="skip" href="#main">본문 바로가기</a><header><div class="nav wrap"><a class="brand" href="/" aria-label="장성카센터 홈"><img class="brand-logo" src="/jangseong-logo.jpg" alt=""><span class="brand-name"><span>장성</span>카센터<small>JANGSEONG CAR CENTER</small></span></a><button class="menu" aria-expanded="false" aria-controls="navlinks"><span></span><span></span><span></span><b>메뉴</b></button><nav id="navlinks" aria-label="주요 메뉴">${NAV.map(([u,n])=>`<a href="${u}" class="${(u==='/'?path==='/':path.startsWith(u))?'active':''}">${n}</a>`).join('')}</nav><a class="top-call" href="tel:0647112882">${page==='home'?'상담 문의':'문의'}</a></div></header>`}
function footer(){return `<section class="final-cta"><div class="wrap"><div><p class="eyebrow">정비가 필요하신가요?</p><h2>먼저 증상을 들려주세요.</h2><p>점검 후 지금 필요한 정비와 다음에 해도 되는 정비를 나누어 설명합니다.</p></div><div class="actions">${button('전화 문의','tel:0647112882','light')}${button('예약 문의','/contact/#booking')}</div></div></section><footer><div class="wrap footer-grid"><div class="footer-brand"><a class="brand invert" href="/" aria-label="장성카센터 홈"><img class="brand-logo" src="/jangseong-logo-footer.png" alt=""><span class="brand-name"><span>장성</span>카센터<small>JANGSEONG CAR CENTER</small></span></a><p class="footer-tagline">과잉정비 없이, 꼭 필요한 정비만.</p><p class="muted footer-address">제주특별자치도 제주시 용해로 115<br>제주국제공항 인근, 용해로 대로변</p></div><div><h3>전체 메뉴</h3>${NAV.map(([u,n])=>`<a href="${u}">${n}</a>`).join('')}</div><div><h3>주요 서비스</h3>${services.slice(0,4).map(s=>`<a href="/services/#${s[0]}">${s[1]}</a>`).join('')}</div><div><h3>문의</h3><a class="footer-phone" href="tel:0647112882">064-711-2882</a><p class="footer-hours">${visitHours()}</p><a href="/contact/#booking">예약 문의 남기기 →</a></div></div><div class="wrap footline">© 2026 장성카센터</div></footer><div class="mobile-cta"><a href="tel:0647112882">전화 문의</a><a href="/contact/#booking">예약 문의</a></div>`}
const hero=(k,title,desc)=>`<section class="page-hero"><div class="wrap"><p class="eyebrow">${k}</p><h1>${title}</h1><p>${desc}</p></div></section>`;
const serviceIconPaths={
 oil:'<path d="M4 10h12v8H4zM7 10V6h6M9 6V3M16 12l4-3h2v6h-2l-4 3M1 8l3 4"/><path d="M21 19s-2 2-2 3a2 2 0 0 0 4 0c0-1-2-3-2-3Z"/>',
 tire:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="m12 7 0-5m0 20v-5M7 12H2m20 0h-5M5 5l3.5 3.5m7 7L19 19M5 19l3.5-3.5m7-7L19 5"/>',
 battery:'<rect x="2" y="6" width="20" height="15" rx="2"/><path d="M6 6V3h4v3m4 0V3h4v3M5 13h5m-2.5-2.5v5M15 13h4"/>',
 aircon:'<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M3.6 10.6l4.1-1.1-1.1-4.1m10.8 13.2-1.1-4.1 4.1-1.1M6.6 18.6l1.1-4.1-4.1-1.1m16.8-2.8-4.1-1.1 1.1-4.1"/>',
 brake:'<circle cx="11" cy="12" r="9"/><circle cx="11" cy="12" r="3"/><path d="M18 5h4v14h-4l-2-3V8zM11 6v1m-6 5h1m5 5v1"/>',
 'transmission-oil':'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M9 2v3m6-3v3M8 10h8M8 15h8m-4-5v8M1 10h3m16 0h3"/>',
 lpg:'<rect x="6" y="5" width="14" height="18" rx="4"/><path d="M10 5V2h6v3M9 11h8M13 14s-3 3-3 4a3 3 0 0 0 6 0c0-1-3-4-3-4Z"/>',
 emissions:'<path d="M2 17h9v5H2zM11 19h4a3 3 0 0 0 0-6h-3a3 3 0 0 1 0-6h5M18 2c-3 3 4 4 1 7M23 6c-3 3 3 4 0 7"/>',
 'electric-vehicle':'<path d="m4 13 3-7h12l3 7M3 13h20v8H3zM7 21v3m12-3v3M6 16h3m8 0h3M13 1l-3 5h4l-2 5"/>',
 'wheel-alignment':'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M3 3l3 3m12 12 3 3M3 21l3-3M18 6l3-3"/>',
 diagnostics:'<path d="M2 4h15v12H2zM6 20h7m-3-4v4M4 10h3l2-3 3 6 2-3h1"/><circle cx="19" cy="18" r="4"/><path d="m22 21 3 3"/>',
 basic:'<path d="M5 3h14v18H5zM8 6h8M8 10h8M8 14h8M8 18h8M2 7h3m14 0h3M2 17h3m14 0h3"/>'
};
const serviceIconColors={oil:['#ffbd50','#ef7d23'],tire:['#d8e0e8','#34485f'],battery:['#f9cd51','#3f454b'],aircon:['#d9effa','#349ac4'],brake:['#e1e7ec','#e47c38'],basic:['#e0eff1','#55a89c'],'transmission-oil':['#fbe4ba','#e88c36'],lpg:['#dcecf1','#4d9aa8'],emissions:['#e5e9ed','#718496'],'electric-vehicle':['#dceddf','#67aa79'],'wheel-alignment':['#e1edcc','#779b50'],diagnostics:['#dceafa','#528bbd']};
const serviceIllustration=(id)=>{
  const [bg,accent]=serviceIconColors[id]||['#e5edf2','#5789a8'];
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="4" y="4" width="56" height="56" rx="16" fill="${bg}"/><circle cx="48" cy="16" r="6" fill="${accent}" opacity=".8"/><g transform="translate(11 11) scale(1.6)" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${serviceIconPaths[id]}</g></svg>`;
};
const serviceCards=(items)=>`<div class="service-grid home-service-grid">${items.map(s=>`<article><div class="service-icon" aria-hidden="true">${serviceIllustration(s[0])}</div><p class="num">${String(serviceCatalog.indexOf(s)+1).padStart(2,"0")}</p><h3>${s[1]}</h3><p class="service-description">${s[2]}</p><a href="/services/#${s[0]}" aria-label="${s[1]} 자세히 보기">자세히 보기 →</a></article>`).join('')}</div>`;
const serviceOverview=()=>serviceGroups.map(group=>`<div class="service-group" aria-labelledby="${group.id}-title"><div class="service-group-heading"><h2 id="${group.id}-title">${group.title}</h2><p>${group.description}</p></div>${serviceCards(group.services)}</div>`).join('');
const serviceRelatedPosts = Object.fromEntries(Object.entries(serviceBlogTopics).map(([id, [title, description]]) => [id, {
  title,
  html: `<p>${description}</p><a class="btn outline" href="/blog/?service=${id}">관련 글 보기 →</a>`
}]));
const serviceDetail=(s,i)=>{
  const related = serviceRelatedPosts[s[0]] || { title: '관련 글', html: '<p>차량 관리와 점검 정보를 확인하세요.</p><a class="btn outline" href="/blog/">관련 글 보기 →</a>' };
  return `<article id="${s[0]}"><div class="detail-title"><span>${String(i+1).padStart(2,"0")}</span><div><p class="eyebrow">SERVICE</p><h2>${s[1]}</h2><p>${s[2]}</p></div></div><div class="detail-grid"><div><h3>이런 증상이 있을 때</h3><p>${s[3]}</p></div><div><h3>주요 점검 항목</h3><p>${s[4]}</p></div><div><h3>정비 진행 방식</h3><p>증상을 듣고 차량을 점검한 뒤 결과와 작업 필요성을 설명합니다. 동의한 작업만 진행합니다.</p></div><div><h3>${related.title}</h3>${related.html}</div></div>${s[0] === 'electric-vehicle' ? '<div class="ev-maintenance-topics" aria-labelledby="ev-maintenance-title"><h3 id="ev-maintenance-title">차량별 점검·정비 안내</h3><div class="detail-grid ev-maintenance-grid"><div id="ev-reduction-oil"><h3>전기차 감속기오일</h3><p>차종별 제조사 기준과 차량 상태를 확인하고, 적합한 규격의 감속기오일로 교환합니다. 교환 시기와 작업 가능 여부는 차종에 따라 안내합니다.</p></div><div><h3>하이브리드 차량 점검</h3><p>엔진오일과 냉각계통 등 관리 항목을 확인합니다. 12V 보조배터리의 반복 방전이나 경고등, 출력 저하가 있다면 증상을 듣고 점검 결과에 따라 필요한 정비와 작업 가능 여부를 안내합니다.</p></div></div></div>' : ''}${button(`${s[1]} 문의하기`,'/contact/#booking','outline')}</article>`;
};
const process=()=>`<div class="process">${[['01','상담','증상과 요구사항 청취'],['02','점검','정밀 점검 및 진단'],['03','안내','결과와 견적 설명'],['04','정비','동의 후 작업 진행'],['05','출고','최종 점검과 관리 안내']].map(x=>`<div><b>${x[0]}</b><h3>${x[1]}</h3><p>${x[2]}</p></div>`).join('')}</div>`;
function home(){return `<main id="main" class="home-page"><style>
@media (min-width:1025px){
.home-page .wrap{width:min(calc(100% - 140px),1560px)}
.home-page .home-hero{min-height:680px}
.home-page .home-hero .hero-content{padding:100px 0}
.home-page .home-hero h1{font-size:clamp(64px,4.8vw,88px);line-height:1.18;letter-spacing:-2.5px}
.home-page .home-hero .eyebrow{font-size:17px}
.home-page .home-hero .hero-description{font-size:clamp(20px,1.35vw,26px);max-width:760px;line-height:1.7}
.home-page .home-hero .btn{font-size:18px;min-height:60px;padding:0 28px}
.home-page .hero-services{font-size:16px;gap:20px;flex-wrap:wrap}
.home-page section:not(.home-hero){padding-top:110px;padding-bottom:110px}
.home-page .section-head h2,.home-page .center-head h2,.home-page .two-col h2{font-size:clamp(42px,3vw,60px);line-height:1.25;letter-spacing:-1.5px}
.home-page .service-group-heading h2{font-size:clamp(29px,2vw,38px)}
.home-page p,.home-page dd,.home-page dt,.home-page .faq button{font-size:18px;line-height:1.75}
.home-page .eyebrow{font-size:15px}
.home-page .service-grid h3,.home-page .reason h3,.home-page .process h3,.home-page .empty-review h3{font-size:24px;line-height:1.4}
.home-page .service-grid article{padding:38px}
.home-page .service-grid article>a,.home-page .section-head>a,.home-page .btn{font-size:17px}
.home-page .process p{font-size:16px}
.home-page .maintenance-guidance-copy p:first-child{font-size:21px}
.home-page .maintenance-guidance-copy p:last-child{font-size:18px}
}

@media (min-width:1025px){
.home-page .wrap{width:min(calc(100% - 120px),1760px)}
.home-page .home-hero{min-height:760px}
.home-page .home-hero .hero-content{padding:115px 0}
.home-page .home-hero h1{font-size:clamp(76px,5.8vw,116px);line-height:1.16}
.home-page .home-hero .eyebrow{font-size:20px}
.home-page .home-hero .hero-description{font-size:clamp(23px,1.55vw,30px);max-width:900px;line-height:1.65}
.home-page .home-hero .btn{font-size:21px;min-height:70px;padding:0 34px}
.home-page .hero-services{font-size:19px;gap:22px}
.home-page .section-head h2,.home-page .center-head h2,.home-page .two-col h2{font-size:clamp(50px,3.5vw,72px)}
.home-page .service-group-heading h2{font-size:clamp(34px,2.4vw,46px)}
.home-page p,.home-page dd,.home-page dt,.home-page .faq button{font-size:21px;line-height:1.75}
.home-page .eyebrow{font-size:17px}
.home-page .service-grid h3,.home-page .reason h3,.home-page .process h3,.home-page .empty-review h3{font-size:28px}
.home-page .service-grid article{padding:44px}
.home-page .home-service-grid .service-icon{height:64px}
.home-page .home-service-grid .service-icon svg{width:64px;height:64px}
.home-page .service-grid .num{font-size:18px}
.home-page .service-grid article>a,.home-page .section-head>a,.home-page .btn{font-size:20px}
.home-page .process p{font-size:19px}
.home-page .process b{width:70px;height:70px;font-size:20px}
.home-page .process:before{top:35px}
.home-page .maintenance-guidance-copy p:first-child{font-size:24px}
.home-page .maintenance-guidance-copy p:last-child{font-size:20px}
body:has(.home-page) header{height:100px}
body:has(.home-page) header .wrap,body:has(.home-page) footer .wrap,body:has(.home-page) .final-cta .wrap{width:min(calc(100% - 120px),1760px)}
body:has(.home-page) header .nav{gap:clamp(14px,1.4vw,30px)}
body:has(.home-page) header .nav nav{gap:clamp(10px,1.3vw,26px)}
body:has(.home-page) header .nav nav a{font-size:clamp(15px,1vw,19px);white-space:nowrap}
body:has(.home-page) header .brand{font-size:clamp(23px,1.65vw,32px)}
body:has(.home-page) header .brand-logo{width:52px;height:52px}
body:has(.home-page) header .brand small{font-size:9px}
body:has(.home-page) .top-call{font-size:17px;padding:14px 20px;white-space:nowrap}
body:has(.home-page) .social-shortcuts{right:20px;gap:12px}
body:has(.home-page) .social-shortcuts a{width:66px;height:66px}
body:has(.home-page) .social-shortcuts .naver{font-size:31px}
body:has(.home-page) .social-shortcuts svg{width:32px;height:32px}
body:has(.home-page) .final-cta h2{font-size:clamp(38px,3vw,60px)}
body:has(.home-page) .final-cta p,body:has(.home-page) .final-cta .btn{font-size:20px}
body:has(.home-page) footer .footer-grid h3{font-size:22px}
body:has(.home-page) footer .footer-grid a,body:has(.home-page) footer .footer-grid p,body:has(.home-page) footer .footer-hours{font-size:18px}
}
@media (min-width:1025px) and (max-width:1300px){body:has(.home-page) header .wrap{width:calc(100% - 40px)}body:has(.home-page) header .nav{gap:10px}body:has(.home-page) header .nav nav{gap:10px}body:has(.home-page) header .nav nav a{font-size:14px}body:has(.home-page) header .brand{font-size:22px}body:has(.home-page) header .brand-logo{width:40px;height:40px}body:has(.home-page) .top-call{font-size:14px;padding:12px}}

/* Larger, balanced desktop homepage layout. */
@media (min-width:1025px){
.home-page .wrap{width:min(calc(100% - 144px),1900px)}
.home-page .home-hero h1{font-size:clamp(68px,4.65vw,96px);line-height:1.2;letter-spacing:-2px}
.home-page .home-hero .eyebrow{font-size:clamp(19px,1.25vw,25px)}
.home-page .home-hero .hero-description{font-size:clamp(23px,1.6vw,32px);max-width:980px;line-height:1.65;word-break:keep-all}
.home-page .home-hero .actions{gap:18px}
.home-page .home-hero .btn{font-size:clamp(21px,1.3vw,26px);min-height:84px;min-width:240px;padding:0 36px}
.home-page .hero-services{font-size:clamp(18px,1.1vw,22px);gap:20px}
.home-page section:not(.home-hero){padding-top:120px;padding-bottom:120px}
.home-page .section-head h2,.home-page .center-head h2,.home-page .two-col h2{font-size:clamp(48px,3.4vw,70px)}
.home-page .service-group-heading h2{font-size:clamp(34px,2.25vw,46px)}
.home-page p,.home-page dd,.home-page dt,.home-page .faq button{font-size:clamp(21px,1.22vw,25px);line-height:1.75}
.home-page .service-grid h3,.home-page .reason h3,.home-page .process h3,.home-page .empty-review h3{font-size:clamp(26px,1.65vw,33px)}
.home-page .home-service-grid .service-icon{height:68px}
.home-page .home-service-grid .service-icon svg{width:68px;height:68px}
.home-page .service-grid article>a,.home-page .section-head>a{font-size:clamp(20px,1.16vw,23px)}
.home-page .btn,body:has(.home-page) .final-cta .btn{min-height:66px;padding:0 30px;font-size:20px}
.home-page .home-hero .btn{min-height:84px;padding:0 36px;font-size:clamp(21px,1.3vw,26px)}
.home-page .process p{font-size:clamp(19px,1.08vw,22px)}
.home-page .maintenance-guidance-copy p:first-child{font-size:clamp(24px,1.4vw,28px)}
.home-page .maintenance-guidance-copy p:last-child{font-size:clamp(20px,1.15vw,23px)}
body:has(.home-page) header .wrap,body:has(.home-page) footer .wrap,body:has(.home-page) .final-cta .wrap{width:min(calc(100% - 144px),1900px)}
body:has(.home-page) .social-shortcuts a{width:72px;height:72px}
body:has(.home-page) .social-shortcuts .naver{font-size:34px}
body:has(.home-page) .social-shortcuts svg{width:36px;height:36px}
body:has(.home-page) .final-cta h2{font-size:clamp(45px,3vw,60px)}
body:has(.home-page) .final-cta p{font-size:clamp(21px,1.2vw,24px)}
body:has(.home-page) footer .footer-grid h3{font-size:25px}
body:has(.home-page) footer .footer-grid a,body:has(.home-page) footer .footer-grid p,body:has(.home-page) footer .footer-hours{font-size:20px}
}
@media (min-width:1500px){
body:has(.home-page) header{height:120px}
body:has(.home-page) header .nav nav{gap:clamp(18px,1.4vw,28px)}
body:has(.home-page) header .nav nav a{font-size:clamp(19px,1.1vw,23px)}
body:has(.home-page) header .brand{font-size:clamp(28px,1.7vw,35px)}
body:has(.home-page) header .brand-logo{width:62px;height:62px}
body:has(.home-page) .top-call{font-size:21px;padding:17px 25px}
}
@media (min-width:1025px) and (max-width:1300px){body:has(.home-page) header .wrap{width:calc(100% - 40px)}}

/* Desktop home: make FAQ rows and header readable. */
@media(min-width:1025px){
.home-page .faq summary{font-size:clamp(23px,1.4vw,29px);line-height:1.5;gap:20px;padding:24px 4px;align-items:center}
.home-page .faq summary span{font-size:1.15em;flex-shrink:0}
.home-page .faq details p{font-size:clamp(21px,1.2vw,25px);line-height:1.75}
body:has(.home-page) header .brand small{font-size:clamp(11px,.72vw,14px);letter-spacing:0;line-height:1.2;margin-top:6px}
}
@media(min-width:1301px){
body:has(.home-page) header .nav nav a{font-size:clamp(18px,1.15vw,24px)}
body:has(.home-page) header .brand{font-size:clamp(27px,1.75vw,36px)}
body:has(.home-page) .top-call{font-size:clamp(20px,1.2vw,25px);padding:18px 26px}
}
@media(min-width:1025px) and (max-width:1300px){
body:has(.home-page) header .nav nav a{font-size:15px}
body:has(.home-page) .top-call{font-size:15px;padding:12px}
}
@media(min-width:1025px){.home-page section:not(.home-hero) .wrap{width:min(calc(100% - 200px),1900px)}}
@media(min-width:1025px){
body:has(.home-page) header .brand-name{letter-spacing:2px}
body:has(.home-page) footer .brand .brand-name{letter-spacing:4px}
body:has(.home-page) header .brand small,body:has(.home-page) footer .brand small{letter-spacing:.25px}
}
@media(min-width:1025px){
.home-page .preview-grid .section-head.compact>a{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;min-height:66px;padding:0 26px;border:1px solid #9ba8b5;border-radius:8px;background:#fff;color:#06274d;font-size:clamp(21px,1.25vw,25px);font-weight:800;line-height:1.2;white-space:nowrap}
.home-page .preview-grid .section-head.compact>a:hover{border-color:#ff7a00;color:#d96400}
.home-page .preview-grid .section-head.compact>a:focus-visible{outline:3px solid #ff7a00;outline-offset:3px}
}
</style><section class="home-hero"><div class="wrap hero-content"><p class="eyebrow light-text">제주 자동차 정비, 장성카센터</p><h1><span>과잉정비 없이,</span><br><span><em>꼭 필요한 정비만</em></span></h1><p class="hero-description">차량의 불편한 증상을 먼저 듣고, 점검 결과에 따라 필요한 정비를 안내합니다.</p><div class="actions">${button('전화 문의','tel:0647112882','light')}${button('예약 문의','/contact/#booking')}</div><div class="hero-services"><span><a href="/services/#oil">엔진오일</a></span><span><a href="/services/#tire">타이어</a></span><span><a href="/services/#battery">배터리</a></span><span><a href="/services/#aircon">에어컨</a></span><span><a href="/services/#brake">브레이크·하체</a></span><span><a href="/services/#electric-vehicle">전기차·하이브리드</a></span></div></div></section><section><div class="wrap section-head maintenance-intro"><div><p class="eyebrow">MAINTENANCE</p><h2>차량의 작은 신호부터<br>차근차근 살핍니다.</h2></div><div class="maintenance-guidance"><svg class="maintenance-guidance-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 8h40a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H28L14 58V48h-2a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z"/><path d="m18 28 4-10h20l4 10M17 28h30v11H17zM21 39v4m22-4v4M22 32h4m12 0h4"/></svg><div class="maintenance-guidance-copy"><p>정비 항목을 정확히 몰라도 괜찮습니다.</p><p>차량 증상을 알려주시면 필요한 점검부터 순서대로 안내해드립니다.</p></div></div></div><div class="wrap">${serviceOverview()}</div></section><section class="split pale"><div class="wrap two-col"><div><p class="eyebrow">WHY JANGSEONG</p><h2>정비보다 먼저,<br>신뢰를 점검합니다.</h2>${[['01','말씀을 먼저 듣습니다','불편한 증상과 운전 환경을 충분히 확인합니다.'],['02','정비 우선순위를 나눕니다','지금 필요한 것과 다음에 해도 되는 것을 구분합니다.'],['03','알고 동의한 뒤 시작합니다','점검 결과와 작업 내용을 쉽게 설명합니다.']].map(x=>`<div class="reason"><b>${x[0]}</b><div><h3>${x[1]}</h3><p>${x[2]}</p></div></div>`).join('')}${button('장성카센터 이야기','/about/','outline')}</div><figure class="principle-photo"><img src="/images/01-checklist.webp" srcset="/images/01-checklist-640.webp 640w, /images/01-checklist.webp 1254w" sizes="(max-width: 800px) calc(100vw - 40px), 560px" width="1254" height="1254" loading="lazy" decoding="async" alt="장성카센터 정비사가 차량 점검표를 들고 점검 항목을 안내하는 모습"></figure></div></section><section><div class="wrap center-head"><p class="eyebrow">HOW WE WORK</p><h2>정비 진행 과정</h2><p>상담부터 출고까지, 고객이 이해하고 선택할 수 있도록 진행합니다.</p></div><div class="wrap">${process()}</div></section><section class="navy"><div class="wrap section-head white"><div><p class="eyebrow orange">RECENT WORK</p><h2>최근 정비 사례</h2></div>${button('전체 사례 보기','/cases/','ghost')}</div><div class="wrap" id="home-repair-posts"><p role="status">정비사례를 불러오고 있습니다.</p></div></section><section><div class="wrap preview-grid"><div><div class="section-head compact"><div><p class="eyebrow">REVIEWS</p><h2>고객후기</h2></div><a href="/reviews-faq/">전체 보기 →</a></div><div class="empty-review"><span aria-hidden="true">“</span><h3>다른곳에서 고착이 심하다고 연료필터 교체 못했는데 여기서 금방 뚝딱 교체 했습니다.</h3><p>네이버 플레이스 · 후기 일부 발췌</p></div></div><div><div class="section-head compact"><div><p class="eyebrow">FAQ</p><h2>자주 묻는 질문</h2></div><a href="/reviews-faq/#faq">전체 보기 →</a></div>${faqHtml(faqs.slice(0,4))}</div></div></section><section><div class="wrap section-head"><div><p class="eyebrow">CAR CARE</p><h2>자동차관리 이야기</h2><p>운전자라면 알아두면 좋은 자동차 관리 이야기</p></div>${button('전체 보기','/car-care/','outline')}</div><div class="wrap" id="home-care-posts"><p role="status">자동차관리 이야기를 불러오고 있습니다.</p></div></section><section class="visit pale"><div class="wrap two-col">${locationMap()}<div><p class="eyebrow">VISIT US</p><h2>제주 용담에서<br>만나 뵙겠습니다.</h2><dl><dt>주소</dt><dd>${visitInfo.address}</dd><dt>운영시간</dt><dd>${visitHours()}</dd><dt>방문 안내</dt><dd>${visitGuidance()}</dd></dl>${button('오시는 길 확인','/contact/')}</div></div></section></main>`}
function about(){return `<main id="main">${hero('SINCE 2002 · JEJU','자동차는 계속 변하지만,\n정비의 기본은 변하지 않습니다.','고객의 이야기를 먼저 듣고, 꼭 필요한 정비만 안내합니다.')}<section><div class="wrap two-col story"><figure class="story-photo"><img src="/images/father-son-repair.png" width="946" height="1663" alt="장성카센터에서 아버지와 아들이 함께 차량 부품을 정비하는 모습"></figure><div class="story-copy"><p class="eyebrow">아버지와 아들이 함께하는 장성카센터</p><h2>제주에서 이어온<br>기본을 지키는 정비</h2><p>차량의 불편한 증상을 먼저 듣고, 점검 결과와 정비가 필요한 이유를 알기 쉽게 설명합니다.</p><p>달라지는 자동차 기술을 꾸준히 공부하며, 오랜 경험에 새로운 배움을 더하고 있습니다.</p><blockquote>“자동차는 지상 최대의 유행 상품이다.<br>그 유행에 맞추어 공부를 지속해야 한다.”</blockquote></div></div></section><section class="pale"><div class="wrap value-grid">${[['먼저 듣습니다','차량의 증상은 운전자가 가장 먼저 느낍니다. 언제, 어떤 상황에서 불편했는지 충분히 듣습니다.'],['확인하고 설명합니다','추측으로 작업하지 않습니다. 점검 결과를 쉬운 말로 설명하고 우선순위를 나눕니다.'],['동의 후 진행합니다','작업 내용과 비용 안내를 확인한 뒤 고객이 동의한 정비만 진행합니다.'],['계속 공부합니다','변화하는 차량 기술과 정비 기준을 익혀 기본에 충실한 정비를 이어갑니다.']].map((x,i)=>`<article><b>0${i+1}</b><h3>${x[0]}</h3><p>${x[1]}</p></article>`).join('')}</div></section>${educationSection}<section class="navy garage-daily"><div class="wrap center-head white"><p class="eyebrow orange">OUR GARAGE</p><h2>상담부터 정비까지,<br>장성카센터의 현장</h2><p>차량을 함께 살펴보고 설명하는 순간부터 실제 정비 현장과 매장 공간까지 소개합니다.</p></div><div class="wrap garage-photos"><figure><img src="/images/02-consultation.webp" srcset="/images/02-consultation-640.webp 640w, /images/02-consultation.webp 1440w" sizes="(max-width: 800px) calc(100vw - 40px), 560px" width="1440" height="1092" loading="lazy" decoding="async" alt="차량 앞에서 정비사가 펜으로 점검표를 짚으며 설명하는 모습"><figcaption>차량을 함께 살펴보며 설명합니다</figcaption></figure><figure><img src="/images/03-repair.webp" srcset="/images/03-repair-640.webp 640w, /images/03-repair.webp 1448w" sizes="(max-width: 800px) calc(100vw - 40px), 300px" width="1448" height="1086" loading="lazy" decoding="async" alt="리프트에 올린 차량을 정비하는 장성카센터 작업 현장"><figcaption>실제 차량 정비 현장</figcaption></figure><figure><img src="/images/04-interior.webp" srcset="/images/04-interior-640.webp 640w, /images/04-interior.webp 1448w" sizes="(max-width: 800px) calc(100vw - 40px), 300px" width="1448" height="1086" loading="lazy" decoding="async" alt="기타와 엔진 부품 테이블이 있는 장성카센터 실내 공간"><figcaption>장성카센터의 매장 공간</figcaption></figure></div></section></main>`}
function servicesPage(){return `<main id="main">${hero('SERVICES','필요한 정비를,\n이해하기 쉽게.','기본 정비 서비스와 장성카센터 특화 정비 서비스를 안내합니다. 차량 상태를 먼저 확인하고 필요한 정비를 설명합니다.')}<section class="notice"><div class="wrap"><b>방문 전 확인해 주세요</b><p>금호타이어 용담점입니다. 중고타이어는 취급하지 않습니다. 수입차는 차종과 작업 항목에 따라 가능 여부가 다르므로 방문 전 문의해 주세요. 비용은 차량 정보를 확인한 후 안내합니다.</p></div></section><section><div class="wrap service-details">${serviceGroups.map(group=>`<div class="service-detail-group"><div class="service-group-heading"><h2>${group.title}</h2><p>${group.description}</p></div>${group.services.map(s=>serviceDetail(s,serviceCatalog.indexOf(s),s[0]==='electric-vehicle'?'<p>전기차 정비 사례 준비 중</p>':undefined)).join('')}</div>`).join('')}</div></section></main>`}
function cases(){return `<main id="main">${hero('MAINTENANCE CASES','말보다 작업으로\n보여드리겠습니다.','실제 정비 사례 자료가 준비되는 대로 차량 증상부터 점검, 작업과 사후 안내까지 투명하게 기록합니다.')}<section class="privacy"><div class="wrap"><b>개인정보 보호 안내</b><p>모든 사례 사진은 차량번호와 고객 얼굴이 보이지 않도록 처리한 뒤 게시합니다.</p></div></section><section><div class="wrap filter-row"><button class="active">전체</button>${services.map(s=>`<button>${s[1].split('과')[0]}</button>`).join('')}</div><div class="wrap case-grid light-cases">${[1,2,3,4,5,6].map(i=>`<article>${placeholder('실제 정비 작업 사진 입력 예정','4:3')}<div class="tags"><span>차량 종류 입력 예정</span><span>정비 항목 입력 예정</span></div><h2>실제 정비 사례 입력 예정</h2><p><b>고객이 말씀한 증상</b><br>실제 증상 내용 입력 예정</p>${button('자세히 보기','/cases/detail/','outline')}</article>`).join('')}</div></section></main>`}
function caseDetail(){return `<main id="main">${hero('MAINTENANCE CASE','실제 정비 사례\n입력 예정','실제 자료 등록을 위한 상세페이지 예시 구조입니다.')}<article class="wrap article-layout"><div class="article-main">${placeholder('실제 대표 작업 사진 입력 예정','16:9')}${[['차량 종류','실제 차량 정보 입력 예정'],['고객이 말씀한 증상','실제 고객 증상 입력 예정'],['점검 결과','실제 점검 결과 입력 예정'],['정비가 필요했던 이유','실제 정비 필요 사유 입력 예정'],['진행한 작업','실제 작업 내용 입력 예정'],['정비 후 안내','실제 사후 관리 안내 입력 예정']].map(x=>`<section><h2>${x[0]}</h2><p>${x[1]}</p></section>`).join('')}<div class="gallery two">${placeholder('실제 작업 사진 입력 예정','4:3')}${placeholder('실제 작업 사진 입력 예정','4:3')}</div></div><aside><b>개인정보 보호</b><p>차량번호와 고객 얼굴은 비노출 처리합니다.</p>${button('이 정비 문의하기','/contact/#booking')}</aside></article></main>`}
const categories=['계절별 점검','엔진오일','타이어','배터리','에어컨','브레이크와 안전점검','초보 운전자 자동차 관리'];
function guide(){return `<main id="main">${hero('CAR CARE GUIDE','내 차를 이해하면,\n관리가 쉬워집니다.','어려운 자동차 용어 대신 초보 운전자도 바로 이해할 수 있는 표현으로 설명합니다.')}<section><div class="wrap category-list">${categories.map((x,i)=>`<button class="${i===0?'active':''}">${x}</button>`).join('')}</div><div class="wrap guide-grid">${categories.map((x,i)=>`<article>${placeholder('관리정보 대표이미지 입력 예정','16:10')}<p class="eyebrow">${x}</p><h2>${i===0?'초보 운전자를 위한 관리정보 입력 예정':`${x} 관리정보 입력 예정`}</h2><p>실제 관리 콘텐츠의 핵심 내용을 짧고 쉽게 소개하는 영역입니다.</p><small>작성일 입력 예정</small><a href="/care-guide/detail/">자세히 보기 →</a></article>`).join('')}</div><div class="wrap blog-note"><div><p class="eyebrow">NAVER BLOG</p><h2>블로그 글과도 연결할 수 있습니다.</h2><p>향후 네이버 블로그의 실제 글이나 홈페이지 내부 콘텐츠를 계속 추가할 수 있는 구조입니다.</p></div><span>연결 정보 입력 예정</span></div></section></main>`}
function guideDetail(){return `<main id="main">${hero('CAR CARE GUIDE','자동차 관리정보\n입력 예정','초보 운전자도 이해하기 쉬운 관리정보 상세페이지 예시입니다.')}<article class="wrap article-layout"><div class="article-main">${placeholder('관리정보 대표이미지 입력 예정','16:9')}<section><h2>이럴 때 확인해 보세요</h2><p>실제 관리정보 내용 입력 예정</p></section><section><h2>운전자가 쉽게 확인하는 방법</h2><p>실제 확인 방법 입력 예정</p></section><section><h2>정비소에 문의해야 할 때</h2><p>실제 안전 안내와 점검 권장 내용 입력 예정</p></section></div><aside><p class="eyebrow">CATEGORY</p><b>카테고리 입력 예정</b><p>작성일 입력 예정</p>${button('차량 증상 문의','/contact/#booking')}</aside></article></main>`}
function faqHtml(){return `<div class="faq" data-managed-faq><p role="status">질문을 불러오고 있습니다.</p></div>`}
function reviews(){return `<main id="main">${hero('REVIEWS & FAQ','고객의 목소리를 듣고,\n궁금증에는 먼저 답합니다.','방문해 주신 고객님의 이야기와 자주 묻는 질문을 확인해 보세요.')}<section class="customer-reviews"><div class="wrap section-head"><div><p class="eyebrow">REAL REVIEWS</p><h2>고객님들이 남겨주신 이야기</h2></div><p>장성카센터를 방문해 주신 고객님의 후기를 소개합니다.</p></div><div class="wrap"><div class="review-grid customer-review-grid"><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>다른곳에서 고착이 심하다고 연료필터 교체 못했는데 여기서 금방 뚝딱 교체 했습니다.</blockquote><div class="review-attribution"><strong>네이버 플레이스</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>단순히 예약드린 부분만 보시는게 아니라 궁금한 부분에대한 답변까지 해주셔서…</blockquote><div class="review-attribution"><strong>마이클</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>차량 꼼꼼하게 보시고 자세한 설명까지~ 전화 예약때부터 친절하게 받아주시더니…</blockquote><div class="review-attribution"><strong>당근</strong><span>후기 일부 발췌</span></div></article></div><div class="review-source-links" style="margin-top:28px;text-align:center"><p>더 많은 후기는 각 플랫폼에서 확인해 보세요.</p><div class="actions" style="justify-content:center;flex-wrap:wrap"><a class="btn light" href="https://naver.me/xjYZUjWZ" target="_blank" rel="noopener noreferrer">네이버 플레이스 보기 ↗</a><a class="btn light" href="https://service.mycle.co.kr/v2/place/3pJY7" target="_blank" rel="noopener noreferrer">마이클 후기 보기 ↗</a><a class="btn light" href="https://www.daangn.com/kr/local-profile/%EC%9E%A5%EC%84%B1%EC%B9%B4%EC%84%BC%ED%84%B0-45k93r2ipy1h/" target="_blank" rel="noopener noreferrer">당근 업체 보기 ↗</a></div><small>플랫폼에서 후기 메뉴를 선택해 주세요.</small></div><details class="more-reviews"><summary>홈페이지 후기 더 보기 <span aria-hidden="true">→</span></summary><div class="review-grid customer-review-grid extra-reviews"><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>항상 꼼꼼하구 최대한 빠르게 정비해주시구…</blockquote><div class="review-attribution"><strong>네이버 플레이스</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>퇴근길에 다녀오고 좋은 기분으로 집으로 돌아가네요</blockquote><div class="review-attribution"><strong>네이버 플레이스</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>공업사 특유의 딱딱함 없이 분위기가 정말 가족 같고 따뜻합니다.</blockquote><div class="review-attribution"><strong>마이클</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>자세한 설명으로 대해주시는 사장님께 항상 감사해요.</blockquote><div class="review-attribution"><strong>당근</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>에어컨 잘 나옵니다. 그리고 매우매우 친절하십니다.</blockquote><div class="review-attribution"><strong>당근</strong><span>후기 일부 발췌</span></div></article><article class="customer-review"><div class="review-quote-mark" aria-hidden="true">“</div><blockquote>타이어 교체시기에 대해서도 물어봤는데 이해하기 쉽게 설명해주시고…</blockquote><div class="review-attribution"><strong>마이클</strong><span>후기 일부 발췌</span></div></article></div></details></div></section><section id="faq" class="pale"><div class="wrap faq-layout"><div><p class="eyebrow">FREQUENTLY ASKED</p><h2>자주 묻는 질문</h2><p>더 궁금한 점은 예약 문의로 차량 증상을 남겨 주세요.</p>${button('직접 문의하기','/contact/#booking')}</div>${faqHtml()}</div></section></main>`}
function contact(){return `<main id="main">${hero('CONTACT & LOCATION','방문 전,\n먼저 문의해 주세요.','차량 정보와 증상을 남겨주시면 실제 운영 정보 확인 후 안내할 수 있습니다.')}<section id="contact-info"><div class="wrap contact-grid contact-location"><div><p class="eyebrow">CONTACT</p><h2>장성카센터<br>연락처와 오시는 길</h2><dl class="contact-dl"><dt>대표 전화</dt><dd><a href="tel:0647112882">064-711-2882</a><br><button class="copy" data-copy="064-711-2882">정보 복사</button></dd><dt>도로명 주소</dt><dd>${visitInfo.address}<br><button class="copy" data-copy="${visitInfo.address}">정보 복사</button></dd><dt>운영시간</dt><dd>${visitHours()}</dd><dt>방문 안내</dt><dd>${visitGuidance()}</dd></dl><div class="actions"><a class="btn light contact-phone" href="tel:0647112882">전화하기</a><a class="btn primary" href="#booking">예약 문의</a></div></div>${locationMap()}</div></section><section class="pale"><div class="wrap before"><div><p class="eyebrow">BEFORE VISIT</p><h2>방문 전 확인사항</h2></div><ul><li>차종과 차량 연식을 확인해 주세요.</li><li>언제부터 어떤 상황에서 증상이 나타났는지 알려주세요.</li><li>수입차는 차종과 작업 항목에 따라 가능 여부가 다릅니다.</li><li>중고타이어는 취급하지 않습니다.</li><li>비용과 소요 시간은 차량 확인 후 안내합니다.</li></ul></div></section><section id="booking"><div class="wrap form-layout"><div><p class="eyebrow">BOOKING REQUEST</p><h2>예약 문의</h2><p>이 양식은 예약을 확정하는 기능이 아닙니다.<br>문의 확인 후 연락드리며, 방문 일정은 상담 후 확정됩니다.</p></div><form id="booking-form" novalidate><div class="closure-notices closure-booking-notices" data-closure-notices aria-label="예약 휴무 안내" aria-live="polite" hidden></div><div class="form-grid"><label>이름 <input name="name" maxlength="80" required placeholder="이름을 입력해 주세요"></label><label>연락처 <input name="phone" maxlength="30" type="tel" required placeholder="010-0000-0000"></label><label>차종 <input name="car" maxlength="100" required placeholder="예: 아반떼"></label><label>차량 연식 <input name="year" maxlength="20" placeholder="예: 2020년"></label><label>문의할 정비 <select name="service" required><option value="">선택해 주세요</option>${services.map(s=>`<option>${s[1]}</option>`).join('')}<option>증상을 잘 모르겠어요</option></select></label><label>희망 방문일 <input name="date" type="date" required></label></div><label>차량 증상 <textarea name="symptom" maxlength="2000" required placeholder="언제, 어떤 상황에서 증상이 나타나는지 적어 주세요."></textarea></label><div class="privacy-notice"><strong>개인정보 수집·이용 안내</strong><p>수집·이용자: 장성카센터<br>목적: 예약 문의 확인, 정비 상담 및 방문 일정 협의<br>필수 항목: 이름, 연락처, 차종, 문의할 정비, 희망 방문일, 차량 증상, 동의 여부 및 접수일시<br>선택 항목: 차량 연식<br>보유·이용 기간: <span data-retention>${RETENTION_TEXT}</span><br>동의를 거부할 수 있으며, 거부하면 온라인 예약 문의를 접수할 수 없습니다. 차량 증상에 주민등록번호 등 불필요한 개인정보를 입력하지 마세요.</p></div><label class="agree"><input type="checkbox" name="agree" required> <span>예약 문의 처리를 위한 개인정보 수집·이용에 동의합니다.</span></label><button class="btn primary" type="submit">예약 문의 접수</button><p class="form-msg" role="status" aria-live="polite" aria-atomic="true"></p></form></div></section></main>`}
const pages={'antifreeze-coolant-guide':()=>antifreezeCoolantSource.match(/<main[\s\S]*?<\/main>/)[0],'snow-day-car-care':()=>snowDayCareSource.match(/<main[\s\S]*?<\/main>/)[0],'engine-oil-level-dipstick':()=>engineOilLevelSource.match(/<main[\s\S]*?<\/main>/)[0],'engine-oil-types-viscosity':()=>engineOilTypesSource.match(/<main[\s\S]*?<\/main>/)[0],'ev-reducer':()=>evReducerSource.match(/<main[\s\S]*?<\/main>/)[0],'instrument-cluster-replacement':()=>instrumentClusterSource.match(/<main[\s\S]*?<\/main>/)[0],'diesel-emissions':()=>dieselEmissionsSource.match(/<main[\s\S]*?<\/main>/)[0],'hybrid-12v-battery':()=>hybrid12vSource.match(/<main[\s\S]*?<\/main>/)[0],'winter-car-check':()=>winterCarCheckSource.match(/<main[\s\S]*?<\/main>/)[0],'lpg-fuel-filter':()=>lpgFuelFilterSource.match(/<main[\s\S]*?<\/main>/)[0],'wheel-alignment':()=>wheelAlignmentSource.match(/<main[\s\S]*?<\/main>/)[0],'transmission-oil-exchange':()=>transmissionExchangeSource.match(/<main[\s\S]*?<\/main>/)[0],'winter-coolant':()=>winterCoolantSource.match(/<main[\s\S]*?<\/main>/)[0],'brake-pad-disc':()=>brakePadDiscSource.match(/<main[\s\S]*?<\/main>/)[0],'tire-replacement':()=>tireReplacementSource.match(/<main[\s\S]*?<\/main>/)[0],'tire-winter-pressure':()=>tireWinterPressureSource.match(/<main[\s\S]*?<\/main>/)[0],'tire-cracks':()=>tireCracksSource.match(/<main[\s\S]*?<\/main>/)[0],'aircon-article':()=>airconArticleSource.match(/<main[\s\S]*?<\/main>/)[0],'battery-article':()=>batteryArticleSource.match(/<main[\s\S]*?<\/main>/)[0],'oil-interval':()=>oilIntervalSource.match(/<main[\s\S]*?<\/main>/)[0],'oil-check':()=>oilCheckSource.match(/<main[\s\S]*?<\/main>/)[0],blog:blogList,'blog-detail':blogDetail,home,about,services:servicesPage,cases,'case-detail':caseDetail,guide,'guide-detail':guideDetail,reviews,contact};
const initialBoardData=window.__BOARD_DATA__;
const initialMain=contentRoute?.admin ? adminShell() : contentRoute ? (initialBoardData ? renderBoard(contentRoute,initialBoardData) : '<main id="main"><section><div class="wrap"><p role="status">콘텐츠를 불러오고 있습니다.</p></div></section></main>') : pages[page]();
const socialShortcuts = `<style>
.social-shortcuts{position:fixed;right:18px;top:50%;transform:translateY(-50%);z-index:50;display:flex;flex-direction:column;gap:9px}
.social-shortcuts a{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;box-shadow:0 3px 12px #10263d35;border:2px solid #fff;text-align:center;line-height:1.1;transition:transform .15s}
.social-shortcuts a:hover,.social-shortcuts a:focus-visible{transform:scale(1.08);outline:3px solid #ff7a00;outline-offset:2px}
.social-shortcuts .naver{background:#03c75a;font-size:25px}.social-shortcuts .instagram{background:linear-gradient(35deg,#f9ce34,#ee2a7b,#6228d7)}.social-shortcuts .daangn{background:#ff6f0f;font-size:13px}.social-shortcuts .mycle{background:#2764e9;font-size:12px}.social-shortcuts .kakao{background:#fee500;color:#301d1c;font-size:12px}
.social-shortcuts svg{width:27px;height:27px}.social-shortcuts .daangn,.social-shortcuts .mycle,.social-shortcuts .kakao{background:#f5f5f5;overflow:hidden}.social-shortcuts .daangn img,.social-shortcuts .mycle img,.social-shortcuts .kakao img{display:block;width:76%;height:76%;object-fit:contain;border-radius:0}
.social-shortcuts .kakao{background:#f5e43b}.social-shortcuts .kakao img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.social-shortcuts .social-toggle{display:none}
@media(max-width:800px){.social-shortcuts{position:fixed;right:12px;top:auto;bottom:calc(78px + env(safe-area-inset-bottom, 0px));transform:none;display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px;background:transparent;max-height:calc(100dvh - 90px);overflow-y:auto;z-index:59}.social-shortcuts a{display:none;width:44px;height:44px;flex:0 0 44px}.social-shortcuts.is-open a{display:flex}.social-shortcuts .social-toggle{display:flex;flex:0 0 48px;width:48px;height:48px;align-items:center;justify-content:center;flex-direction:column;gap:1px;border:2px solid white;border-radius:50%;background:#0c3868;color:#fff;box-shadow:0 3px 12px #10263d55;font-size:11px;font-weight:800;line-height:1;cursor:pointer}.social-shortcuts .social-toggle svg{width:21px;height:21px}.social-shortcuts .social-toggle:focus-visible{outline:3px solid #ff7a00;outline-offset:2px}.social-shortcuts .daangn,.social-shortcuts .mycle,.social-shortcuts .kakao{font-size:11px}}
</style><nav class="social-shortcuts" aria-label="장성카센터 외부 채널 바로가기">
<a class="naver" href="https://naver.me/xjYZUjWZ" target="_blank" rel="noopener noreferrer" aria-label="네이버 플레이스 (새 창)" title="네이버 플레이스">N</a>
<a class="instagram" href="https://www.instagram.com/jang.seong_car" target="_blank" rel="noopener noreferrer" aria-label="인스타그램 (새 창)" title="인스타그램"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>
<a class="daangn" href="https://www.daangn.com/kr/local-profile/%EC%9E%A5%EC%84%B1%EC%B9%B4%EC%84%BC%ED%84%B0-45k93r2ipy1h/" target="_blank" rel="noopener noreferrer" aria-label="당근 (새 창)" title="당근"><img src="data:image/webp;base64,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" alt=""></a>
<a class="mycle" href="https://service.mycle.co.kr/v2/place/3pJY7" target="_blank" rel="noopener noreferrer" aria-label="마이클 (새 창)" title="마이클"><img src="data:image/webp;base64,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" alt=""></a>
<a class="kakao" href="https://pf.kakao.com/_LRvqG" target="_blank" rel="noopener noreferrer" aria-label="카카오톡 채널 (새 창)" title="카카오톡 채널"><img src="data:image/webp;base64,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" alt=""></a><button class="social-toggle" type="button" aria-label="SNS 채널 열기" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 11l8-5M8 13l8 5"/></svg><span>SNS</span></button></nav>`;
document.querySelector('#app').innerHTML=header()+((!contentRoute && (page==='home'||page==='contact'))?'<aside class="closure-notices" data-closure-notices aria-label="휴무 안내" aria-live="polite" hidden></aside>':'')+(page==='home'&&!contentRoute?socialShortcuts:'')+initialMain+footer();
if(page==='services' && location.hash){requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());}
const socialNav=document.querySelector('.social-shortcuts');
const socialToggle=socialNav?.querySelector('.social-toggle');
socialToggle?.addEventListener('click',()=>{const open=socialNav.classList.toggle('is-open');socialToggle.setAttribute('aria-expanded',String(open));socialToggle.setAttribute('aria-label',open?'SNS 채널 닫기':'SNS 채널 열기')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&socialNav?.classList.contains('is-open')){socialNav.classList.remove('is-open');socialToggle.setAttribute('aria-expanded','false');socialToggle.setAttribute('aria-label','SNS 채널 열기');socialToggle.focus()}});
if(page==='blog') initBlogCategories();
document.querySelector('.menu').addEventListener('click',e=>{const b=e.currentTarget; b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true')});
document.querySelectorAll('.copy').forEach(b=>b.addEventListener('click',async()=>{await navigator.clipboard?.writeText(b.dataset.copy); b.textContent='복사됨'}));
document.querySelectorAll('.filter-row button,.category-list button').forEach(b=>b.addEventListener('click',()=>{b.parentElement.querySelector('.active')?.classList.remove('active');b.classList.add('active')}));
if (!contentRoute && (page === 'home' || page === 'contact')) {
  const closures = createClosureStore();
  initClosureNotices(closures);
  initBookingForm(document.querySelector('#booking-form'), closures);
}
document.head.insertAdjacentHTML('beforeend',`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'AutoRepair','name':'장성카센터','foundingDate':'2002','description':'2002년부터 제주에서 기본을 지키는 자동차 정비소','address':{'@type':'PostalAddress','addressLocality':'제주시','addressRegion':'제주특별자치도','addressCountry':'KR'}})}</script>`);

if(contentRoute?.admin){updateBoardMeta(contentRoute,{});initAdmin();}
else if(contentRoute){
  const displayBoard=data=>{document.querySelector('#main').outerHTML=renderBoard(contentRoute,data);updateBoardMeta(contentRoute,data);initSearch(data.posts||[],contentRoute.category);};
  if(initialBoardData) displayBoard(initialBoardData);
  else getBoardData(contentRoute).then(displayBoard).catch(()=>displayBoard({error:true}));
}
else if(page==='home'||page==='reviews') initHomeBoards();



