# /battle — PR 한다이 깨자

## 설명

두 GitHub PR URL을 받아 세 명의 심사위원(Judge_DOC, Judge_CODE, Judge_TEST)이
각각 100점 만점으로 심사한 뒤, 총 300점 기준으로 승자를 결정합니다.

## 사용법

```
/battle <PR_URL_1> <PR_URL_2>
/battle <PR_URL_1> <PR_URL_2> --token <GITHUB_TOKEN>
```

## 예시

```
/battle https://github.com/owner/repo/pull/42 https://github.com/owner/repo/pull/43
```

## 실행 절차

이 커맨드가 호출되면 다음 순서로 진행합니다:

1. **PR 정보 수집**
    - MCP 도구 `fetch_pr_info`로 두 PR의 제목, 본문, diff, 파일 목록을 가져옵니다.
    - GitHub Token이 없으면 공개 PR만 접근 가능합니다.

2. **심사 진행**
    - MCP 도구 `battle_prs`를 호출해 세 심사위원이 병렬로 심사합니다.
    - Judge_DOC: 문서 품질 심사 (100점)
    - Judge_CODE: 코드품질 심사 (100점)
    - Judge_TEST: 테스트 심사 (100점)

3. **결과 출력**
    - 스코어보드, 최종 판정, 심사위원별 상세 평가를 출력합니다.

## 주의사항

- Private 레포의 PR은 `GITHUB_TOKEN` 환경변수 또는 `--token` 인자가 필요합니다.
- `ANTHROPIC_API_KEY`가 환경변수에 있어야 합니다.
- diff가 매우 큰 PR(20,000자 초과)은 앞부분만 심사합니다.
