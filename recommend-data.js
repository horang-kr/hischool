// recommend-data.js — 추천 출처·항목 데이터. 조사 JSON에서 생성했다. 손으로 고쳐도 된다.
// sources: { id, name, org, year, url, doi, checked, note }
// recs: 월령 창형 { category, title, from, to, source } 또는 목표형 { category, title, minAge, maxAge, source }
export const SOURCES = [
  {
    "id": "nhis-checkup",
    "name": "영유아 건강검진·구강검진 검진시기",
    "org": "국민건강보험공단",
    "year": 2026,
    "url": "https://www.nhis.or.kr/nhis/healthin/wbhaca04800m01.do",
    "doi": "",
    "checked": "2026-09-27",
    "note": "일반검진 8차(14~35일/4~6/9~12/18~24/30~36/42~48/54~60/66~71개월), 구강검진 4차(18~29/30~41/42~53/54~65개월). 페이지에 발행연도 표기 없음 → 확인일 기준 현행 연도 기재."
  },
  {
    "id": "kdca-vax-2026",
    "name": "표준예방접종일정표(2026) 어린이 국가예방접종",
    "org": "질병관리청 예방접종도우미",
    "year": 2026,
    "url": "https://nip.kdca.go.kr/irhp/infm/goVcntInfo.do?menuLv=1&menuCd=115",
    "doi": "",
    "checked": "2026-09-27",
    "note": "표는 이미지(Immunization_Schedule_for_Children_2026.jpg)로 제공. 해당 이미지를 내려받아 각 백신 차수 월령을 직접 판독함. 페이지 최종검토일 2024-01-15이나 게시된 표는 2026년판."
  },
  {
    "id": "kdca-flu",
    "name": "인플루엔자 국가예방접종 지원사업",
    "org": "질병관리청 예방접종도우미",
    "year": 2026,
    "url": "https://nip.kdca.go.kr/irhp/infm/goVcntInfo.do?menuLv=1&menuCd=134",
    "doi": "",
    "checked": "2026-09-27",
    "note": "대상 생후 6개월~14세. 만 9세 미만 최초 접종자는 2회 접종."
  },
  {
    "id": "kapd-oral",
    "name": "어린이 구강건강 정보 (첫 치과검진·양치)",
    "org": "대한소아치과학회",
    "year": 2026,
    "url": "https://www.kapd.org/general/content/info/information01.php",
    "doi": "",
    "checked": "2026-09-27",
    "note": "최초 치과검진 시기 12개월경, 불소치약 완두콩 크기·1일 3회 양치 기준 제시. 페이지에 게시연도 표기 없음 → 확인일 기준 연도 기재."
  },
  {
    "id": "who-move-2019",
    "name": "Guidelines on physical activity, sedentary behaviour and sleep for children under 5 years of age",
    "org": "WHO",
    "year": 2019,
    "url": "https://www.who.int/publications/i/item/9789241550536",
    "doi": "",
    "checked": "2026-09-27",
    "note": "권고 수치는 WHO 보도자료(24-04-2019)에서 교차확인: 1세 미만 엎드려놀기 30분·화면 비권장·수면 14~17h(0~3m)/12~16h(4~11m), 1~2세 신체활동 180분·수면 11~14h·1세 화면 비권장/2세 1시간 이하, 3~4세 180분(중강도 이상 60분 포함)·화면 1시간 이하·수면 10~13h, 구속기구 1회 1시간 이내."
  },
  {
    "id": "who-cf-2023",
    "name": "WHO Guideline for complementary feeding of infants and young children 6–23 months of age",
    "org": "WHO",
    "year": 2023,
    "url": "https://www.who.int/publications/i/item/9789240081864",
    "doi": "",
    "checked": "2026-09-27",
    "note": "권고 본문은 ENN 요약(ennonline.net/fex/72)에서 교차확인: 6개월 보충식 시작, 모유 2년 이상, 고기·생선·달걀 매일, 채소·과일 매일, 첨가당·단 음료·주스 회피, 반응적 수유."
  },
  {
    "id": "kdca-nutrition",
    "name": "국가건강정보포털 – 식이영양(영유아)",
    "org": "질병관리청",
    "year": 2026,
    "url": "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=5212",
    "doi": "",
    "checked": "2026-09-27",
    "note": "최종수정 2026-07-07. 6개월까지 완전 모유수유, 6개월경 이유식 1일 1회 시작, 철분 강화식품, 생우유 12개월 이전 주음료 금지, 돌 전 꿀 금지, 12개월경 3끼+간식 1~2회."
  },
  {
    "id": "kdca-pa",
    "name": "국가건강정보포털 – 신체활동",
    "org": "질병관리청",
    "year": 2026,
    "url": "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6251",
    "doi": "",
    "checked": "2026-09-27",
    "note": "최종수정 2026-07-27. 아동·청소년(6~18세) 매일 60분 이상 유산소 활동, 영유아(3~5세) 매일 다양한 신체활동·좌식시간 최소화."
  },
  {
    "id": "mohw-diet-2021",
    "name": "한국인을 위한 식생활지침 (9개 수칙)",
    "org": "보건복지부·농림축산식품부·식품의약품안전처",
    "year": 2021,
    "url": "https://www.mohw.go.kr/board.es?act=view&bid=0027&list_no=365279&mid=a10503010100",
    "doi": "",
    "checked": "2026-09-27",
    "note": "2021-04-14 발표. 채소·과일·단백질 균형, 덜 짜게·덜 달게·덜 기름지게, 물 충분히, 아침식사 챙기기 등."
  },
  {
    "id": "aapd-ecc-2025",
    "name": "Policy on Early Childhood Caries (ECC)",
    "org": "American Academy of Pediatric Dentistry",
    "year": 2025,
    "url": "https://www.aapd.org/research/oral-health-policies--recommendations/early-childhood-caries-classifications-consequences-and-preventive-strategies/",
    "doi": "",
    "checked": "2026-09-27",
    "note": "첫 치아 맹출 후 6개월 이내·늦어도 12개월까지 dental home, 12개월 이후 야간 젖병/수시 수유 회피, 6~12개월 주스 금지, 1~3세 주스 1일 4oz(약 120mL) 이하."
  },
  {
    "id": "aap-literacy-2024",
    "name": "Literacy Promotion: An Essential Component of Primary Care Pediatric Practice (Policy Statement)",
    "org": "American Academy of Pediatrics",
    "year": 2024,
    "url": "https://doi.org/10.1542/peds.2024-069090",
    "doi": "10.1542/peds.2024-069090",
    "checked": "2026-09-27",
    "note": "출생부터 최소 유치원 시기까지 함께 소리 내어 읽기 권고. 2014년 정책의 첫 개정."
  },
  {
    "id": "aap-vitd-2008",
    "name": "Prevention of Rickets and Vitamin D Deficiency in Infants, Children, and Adolescents",
    "org": "American Academy of Pediatrics",
    "year": 2008,
    "url": "https://doi.org/10.1542/peds.2008-1862",
    "doi": "10.1542/peds.2008-1862",
    "checked": "2026-09-27",
    "note": "영아 비타민D 1일 400 IU 권고. 2019년 이전 문헌이나 학회 공식 권고라 채택."
  },
  {
    "id": "takahashi-2023",
    "name": "Screen Time at Age 1 Year and Communication and Problem-Solving Developmental Delay at 2 and 4 Years",
    "org": "JAMA Pediatrics",
    "year": 2023,
    "url": "https://doi.org/10.1001/jamapediatrics.2023.3057",
    "doi": "10.1001/jamapediatrics.2023.3057",
    "checked": "2026-09-27",
    "note": "코호트 7,097쌍. 1세 화면시청 시간과 2·4세 의사소통·문제해결 발달지연의 용량-반응 관계."
  },
  {
    "id": "brushe-2024",
    "name": "Screen Time and Parent-Child Talk When Children Are Aged 12 to 36 Months",
    "org": "JAMA Pediatrics",
    "year": 2024,
    "url": "https://doi.org/10.1001/jamapediatrics.2023.6790",
    "doi": "10.1001/jamapediatrics.2023.6790",
    "checked": "2026-09-27",
    "note": "화면시청 1분 증가마다 듣는 어른 말·아이 발화·주고받는 대화 횟수 감소."
  },
  {
    "id": "infancy-turns-2022",
    "name": "Infants who experience more adult-initiated conversations have better expressive language in toddlerhood",
    "org": "Infancy",
    "year": 2022,
    "url": "https://doi.org/10.1111/infa.12487",
    "doi": "10.1111/infa.12487",
    "checked": "2026-09-27",
    "note": "영아기 어른이 먼저 거는 대화량이 걸음마기 표현언어와 연관."
  },
  {
    "id": "ajcn-veg-2021",
    "name": "Supporting strategies for enhancing vegetable liking in the early years of life: an umbrella review of systematic reviews",
    "org": "The American Journal of Clinical Nutrition",
    "year": 2021,
    "url": "https://doi.org/10.1093/ajcn/nqaa384",
    "doi": "10.1093/ajcn/nqaa384",
    "checked": "2026-09-27",
    "note": "반복 맛보기 노출이 채소 수용도를 높인다는 체계적 문헌고찰의 우산고찰. 노출 8~10회 이상 기준은 USDA NESR 검토 결과와 일치."
  },
  {
    "id": "myopia-outdoor-2024",
    "name": "Efficacy of outdoor interventions for myopia in children and adolescents: a systematic review and meta-analysis",
    "org": "Frontiers in Public Health",
    "year": 2024,
    "url": "https://doi.org/10.3389/fpubh.2024.1452567",
    "doi": "10.3389/fpubh.2024.1452567",
    "checked": "2026-09-27",
    "note": "RCT 7편·9,437명. 야외활동 중재가 근시 발생률·안축장·굴절이상을 유의하게 개선."
  }
];

export const RECS = [
  {
    "category": "health",
    "title": "영유아 건강검진 1차 (생후 14~35일)",
    "from": 0,
    "to": 1,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 2차 (4~6개월)",
    "from": 4,
    "to": 6,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 3차 (9~12개월)",
    "from": 9,
    "to": 12,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 4차 (18~24개월)",
    "from": 18,
    "to": 24,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 5차 (30~36개월)",
    "from": 30,
    "to": 36,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 6차 (42~48개월)",
    "from": 42,
    "to": 48,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 7차 (54~60개월)",
    "from": 54,
    "to": 60,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 건강검진 8차 (66~71개월)",
    "from": 66,
    "to": 71,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 구강검진 1차 (18~29개월)",
    "from": 18,
    "to": 29,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 구강검진 2차 (30~41개월)",
    "from": 30,
    "to": 41,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 구강검진 3차 (42~53개월)",
    "from": 42,
    "to": 53,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "영유아 구강검진 4차 (54~65개월)",
    "from": 54,
    "to": 65,
    "source": "nhis-checkup"
  },
  {
    "category": "health",
    "title": "출생 직후 접종 (B형간염 1차·BCG)",
    "from": 0,
    "to": 0,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "1개월 접종 (B형간염 2차)",
    "from": 1,
    "to": 1,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "2개월 접종 (DTaP·폴리오·Hib·폐렴구균·로타 1차)",
    "from": 2,
    "to": 2,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "4개월 접종 (DTaP·폴리오·Hib·폐렴구균·로타 2차)",
    "from": 4,
    "to": 4,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "6개월 접종 (B형간염·DTaP·Hib·폐렴구균·로타 3차)",
    "from": 6,
    "to": 6,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "폴리오 3차 (6~18개월)",
    "from": 6,
    "to": 18,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "12~15개월 접종 (MMR·수두·Hib·폐렴구균 4차)",
    "from": 12,
    "to": 15,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "A형간염 1~2차 (12~35개월, 6개월 간격)",
    "from": 12,
    "to": 35,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "일본뇌염 접종 시작 (12~23개월)",
    "from": 12,
    "to": 23,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "15~18개월 접종 (DTaP 4차)",
    "from": 15,
    "to": 18,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "일본뇌염 추가접종 (24~35개월)",
    "from": 24,
    "to": 35,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "만 4~6세 접종 (DTaP 5차·폴리오 4차·MMR 2차)",
    "from": 48,
    "to": 83,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "일본뇌염 불활성화 4차 (만 6세)",
    "from": 72,
    "to": 83,
    "source": "kdca-vax-2026"
  },
  {
    "category": "health",
    "title": "첫 치과 검진 (첫 돌 무렵)",
    "from": 12,
    "to": 12,
    "source": "kapd-oral"
  },
  {
    "category": "health",
    "title": "인플루엔자 접종 (매년 가을, 첫해 2회)",
    "minAge": 6,
    "maxAge": 84,
    "source": "kdca-flu"
  },
  {
    "category": "health",
    "title": "불소치약으로 하루 2~3회 양치하기",
    "minAge": 6,
    "maxAge": 84,
    "source": "kapd-oral"
  },
  {
    "category": "meal",
    "title": "[식습관] 생후 6개월까지 모유만 먹이기",
    "minAge": 0,
    "maxAge": 6,
    "source": "kdca-nutrition"
  },
  {
    "category": "meal",
    "title": "[영양제] 비타민D 400 IU 매일 먹이기",
    "minAge": 0,
    "maxAge": 12,
    "source": "aap-vitd-2008"
  },
  {
    "category": "meal",
    "title": "[식습관] 6개월 이유식 시작, 꿀·생우유 금지",
    "minAge": 6,
    "maxAge": 12,
    "source": "kdca-nutrition"
  },
  {
    "category": "meal",
    "title": "[영양] 철분 많은 고기·생선·달걀 매일 주기",
    "minAge": 6,
    "maxAge": 24,
    "source": "who-cf-2023"
  },
  {
    "category": "meal",
    "title": "[식습관] 첨가당·단 음료 주지 않기",
    "minAge": 6,
    "maxAge": 24,
    "source": "who-cf-2023"
  },
  {
    "category": "meal",
    "title": "[식습관] 하루 3끼·간식 1~2회 규칙적으로",
    "minAge": 12,
    "maxAge": 36,
    "source": "kdca-nutrition"
  },
  {
    "category": "meal",
    "title": "[식습관] 밤중 수유·젖병 끊고 주스 줄이기",
    "minAge": 12,
    "maxAge": 48,
    "source": "aapd-ecc-2025"
  },
  {
    "category": "meal",
    "title": "[식습관] 새 채소는 8~10회 이상 반복 제공",
    "minAge": 6,
    "maxAge": 60,
    "source": "ajcn-veg-2021"
  },
  {
    "category": "meal",
    "title": "[영양] 채소·과일·단백질 균형 있게 차리기",
    "minAge": 24,
    "maxAge": 84,
    "source": "mohw-diet-2021"
  },
  {
    "category": "meal",
    "title": "[식습관] 덜 짜게·덜 달게, 아침 꼭 먹기",
    "minAge": 36,
    "maxAge": 84,
    "source": "mohw-diet-2021"
  },
  {
    "category": "meal",
    "title": "[식습관] 단 음료 대신 물 충분히 마시기",
    "minAge": 48,
    "maxAge": 84,
    "source": "mohw-diet-2021"
  },
  {
    "category": "edu",
    "title": "[읽기] 매일 그림책 소리 내어 함께 읽기",
    "minAge": 0,
    "maxAge": 84,
    "source": "aap-literacy-2024"
  },
  {
    "category": "edu",
    "title": "[언어] 아이 소리에 바로 응답하며 말 걸기",
    "minAge": 0,
    "maxAge": 12,
    "source": "infancy-turns-2022"
  },
  {
    "category": "edu",
    "title": "[스크린] 돌 전에는 영상 보여주지 않기",
    "minAge": 0,
    "maxAge": 12,
    "source": "who-move-2019"
  },
  {
    "category": "health",
    "title": "[수면] 하루 14~17시간, 낮밤 리듬 잡기",
    "minAge": 0,
    "maxAge": 4,
    "source": "who-move-2019"
  },
  {
    "category": "health",
    "title": "[수면] 하루 12~16시간 낮잠 포함해 재우기",
    "minAge": 4,
    "maxAge": 12,
    "source": "who-move-2019"
  },
  {
    "category": "edu",
    "title": "[스크린] 만 2세까지 영상 시간 최소화하기",
    "minAge": 12,
    "maxAge": 24,
    "source": "takahashi-2023"
  },
  {
    "category": "edu",
    "title": "[언어] TV 끄고 주고받는 대화 늘리기",
    "minAge": 12,
    "maxAge": 48,
    "source": "brushe-2024"
  },
  {
    "category": "health",
    "title": "[수면] 하루 11~14시간 규칙적으로 재우기",
    "minAge": 12,
    "maxAge": 36,
    "source": "who-move-2019"
  },
  {
    "category": "edu",
    "title": "[스크린] 하루 1시간 이하, 어른과 함께 보기",
    "minAge": 24,
    "maxAge": 60,
    "source": "who-move-2019"
  },
  {
    "category": "health",
    "title": "[수면] 하루 10~13시간 규칙적으로 재우기",
    "minAge": 36,
    "maxAge": 60,
    "source": "who-move-2019"
  },
  {
    "category": "edu",
    "title": "[읽기] 글자·소리 놀이로 읽기 준비하기",
    "minAge": 48,
    "maxAge": 84,
    "source": "aap-literacy-2024"
  },
  {
    "category": "activity",
    "title": "[놀이] 하루 여러 번 바닥에서 상호작용 놀이",
    "minAge": 0,
    "maxAge": 12,
    "source": "who-move-2019"
  },
  {
    "category": "activity",
    "title": "[놀이] 깨어 있을 때 하루 30분 엎드려 놀기",
    "minAge": 0,
    "maxAge": 12,
    "source": "who-move-2019"
  },
  {
    "category": "activity",
    "title": "[놀이] 유모차·아기띠 1시간 넘게 태우지 않기",
    "minAge": 0,
    "maxAge": 36,
    "source": "who-move-2019"
  },
  {
    "category": "activity",
    "title": "[놀이] 하루 180분 이상 몸으로 놀기",
    "minAge": 12,
    "maxAge": 60,
    "source": "who-move-2019"
  },
  {
    "category": "activity",
    "title": "[야외] 매일 40~60분 바깥에서 놀기 (근시 예방)",
    "minAge": 72,
    "maxAge": 84,
    "source": "myopia-outdoor-2024"
  },
  {
    "category": "activity",
    "title": "[놀이] 숨찰 만큼 뛰는 놀이 하루 60분",
    "minAge": 36,
    "maxAge": 72,
    "source": "who-move-2019"
  },
  {
    "category": "activity",
    "title": "[놀이] 앉아 있는 시간 줄이고 자주 움직이기",
    "minAge": 36,
    "maxAge": 84,
    "source": "kdca-pa"
  },
  {
    "category": "activity",
    "title": "[놀이] 매일 60분 이상 활발한 신체활동",
    "minAge": 72,
    "maxAge": 84,
    "source": "kdca-pa"
  }
];
