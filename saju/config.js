/* 사주 페이지 설정. 값은 이 파일만 고치면 됩니다. */
window.SAJU_CONFIG = {
  // 결제·리포트 API 주소. 비어 있으면 결제 버튼 대신 예시 리포트가 열립니다.
  // 예: 'https://saju-gate.<계정>.workers.dev'
  apiBase: '',

  // 토스페이먼츠 결제위젯 클라이언트 키. 테스트는 test_ck_, 실서비스는 live_ck_.
  // 시크릿 키는 절대 이 파일에 넣지 않습니다. 서버(worker) 시크릿으로만 둡니다.
  tossClientKey: ''
};
