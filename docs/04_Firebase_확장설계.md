> **v1.3.0 운영 방법은 00_업데이트_가이드_v1.3.md를 우선 참고하세요. 이 문서는 이전 버전 참고 기록입니다.**

> **이 문서는 이전 버전 참고 자료입니다. v1.2 운영은 00_업데이트_가이드_v1.2.md 기준입니다.**

# Firebase QR 다운로드 후속 설계
현재 v1에서는 QR 버튼이 비활성화되며, Firebase SDK·서버 업로드가 없다.

## 목표
관리자 활성화 및 촬영 사용자 동의를 얻은 경우에 한하여 최종 합성 파일만 일시 저장. 원본 사진·학생 정보 업로드 금지. 링크가 없으면 사진을 나열하거나 조회할 수 없도록 한다.

## 제안 구조
- Firebase Hosting: 웹앱과 다운로드 랜딩 페이지 (HTTPS).
- Firebase Authentication: 관리자 또는 기기 인증(서버 쓰기 인증용). 로컬 PIN을 서버 인증으로 사용하지 않음.
- Cloud Functions/API: 인증 확인, 업로드 요청 제한, 크기·MIME 제한, 충분한 난수 토큰 생성, 만료 시간 강제, 업로드 및 다운로드의 권한 확인.
- Cloud Storage: private bucket/object. 최종 합성 JPEG/PNG만 저장. 공개 읽기나 리스트 권한은 금지.
- Firestore: tokenHash(원문 토큰 대신 해시), objectPath, createdAt, expiresAt, revoked, downloadCount; 사진이나 이름 저장하지 않음.
- 스캔 링크: https://배포도메인/d/<128bit 이상 난수 토큰>. QR 자체는 링크를 시각화할 뿐 실제 접근 가능한 다운로드 엔드포인트 구현 후 활성화.
- GET 요청: 토큰 해시 매칭·만료 확인 → 서버에서 파일을 순차 스트리밍하거나 짧은 유효기간의 다운로드 URL 발급. 영구 Firebase downloadToken을 공개하는 방식은 지양.
- 만료: 다운로드 엔드포인트가 현재 시간으로 만료를 항상 확인. 스케줄된 함수가 만료 문서·Storage 객체를 정기 삭제하고 삭제 실패 재시도. Firestore TTL만으로 객체 제거를 해결할 수 없음.
- 이벤트 단위 요청률 제한 및 스캔 링크 접근 로그 최소화. 링크는 전달될 수 있음을 동의 화면에 설명. 파일 저장 기간을 짧게 설정(예: 관리자 선택 10~60분).

## 보안 정책 초안 (실제 서버 개발/테스트 필요)

클라이언트가 Storage/Firestore에 직접 읽거나 쓰는 방식은 금지하고 인증·검증된 Cloud Functions를 경유한다. Admin SDK 접근은 Security Rules를 우회하므로 함수 내부의 검증이 필수이다.

Storage rules 개념:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{object=**} {
      allow read, write: if false;
    }
  }
}
```
Firestore rules 개념:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

배포 시 공식 최신 문서와 요금, 프로젝트 지역, 데이터 보관 정책, 학교 개인정보 보호 절차 확인. 실제 QR 링크 만료 테스트, 다른 토큰 추측 시도, 직접 Storage 접근 실패, 삭제 재시도, 서버 업로드 동의 철회/삭제, 네트워크 실패 복구까지 검증한 뒤 기능 활성화.

## 통합 위치

현재 js/app.js의 결과 화면에 있는 비활성 QR 버튼을 권한 및 연결 상태 확인 후 활성화한다. state.finalBlob만 사용하며 앱 종료 시 기존 로컬 사진 처리 방식을 유지. 업로드 전 명시적 동의와 처리 기한 안내, 업로드 후 실제 접근 가능한 링크와 QR 생성, 서버 실패 시 로컬 다운로드 제공. 가입/로그인은 다운로드 학생에게 요구하지 않되 다운로드 토큰 인증을 사용한다.

## 4단계 추가 개선

GIF/동영상 저장은 별도 동의 및 촬영 시 메모리 측정 후 도입. PWA 캐시 갱신과 iPad 홈 화면 설치, 오프라인 재시작을 검증하고 필요 시 버전 관리 및 오프라인 안내 보완.
