# 🥊 PR 한다이 깨자

> 두 GitHub PR을 비교해 세 명의 심사위원이 점수를 매기고 승자를 가립니다.

[![Works with Claude Code](https://img.shields.io/badge/works%20with-Claude%20Code-111111?style=flat-square)](https://claude.ai/code)
[![MCP Compatible](https://img.shields.io/badge/MCP-compatible-111111?style=flat-square)](https://modelcontextprotocol.io)

---

## 어떻게 동작하나요?

PR URL 두 개를 주면, 세 명의 심사위원이 독립적으로 평가합니다.

```
📄 Judge_DOC  — PR 본문, 문서, 링크 품질
🔍 Judge_CODE — 코드 구현 정확성, 품질, 아키텍처
🧪 Judge_TEST — 테스트 존재 여부, 품질, 커버리지
```

각자 100점을 매기고, 300점 만점 기준으로 더 높은 PR이 이깁니다.

## 설치

### 1. 저장소 클론

```bash
git clone https://github.com/your-username/pr-battle.git
cd pr-battle
```

### 2. MCP 서버 의존성 설치

```bash
cd mcp-server && npm install && cd ..
```

### 3. 환경 변수 설정

```bash
cp .env.example .env
# .env 파일을 열어 GITHUB_TOKEN, ANTHROPIC_API_KEY 입력
```

### 4a. Claude Code 플러그인으로 사용

```bash
/plugin install ./path/to/pr-battle
```

또는 Claude Desktop UI에서: Customize → + Personal Plugins → Add from Repository

### 4b. MCP 서버로 사용

`claude_desktop_config.json`에 추가:

```json
{
  "mcpServers": {
    "pr-battle": {
      "command": "node",
      "args": [
        "/absolute/path/to/pr-battle/mcp-server/index.js"
      ],
      "env": {
        "GITHUB_TOKEN": "ghp_...",
        "ANTHROPIC_API_KEY": "sk-..."
      }
    }
  }
}
```

## 사용법

### Claude Code에서

```
/battle https://github.com/owner/repo/pull/42 https://github.com/owner/repo/pull/43
```

단일 PR 심사:

```
/pr-review https://github.com/owner/repo/pull/42
```

### MCP 도구로 (Claude Desktop 등)

```
battle_prs 도구를 써서 두 PR을 비교해줘:
- PR 1: https://github.com/owner/repo/pull/42
- PR 2: https://github.com/owner/repo/pull/43
```

## 결과 예시

```
╔══════════════════════════════════════════╗
║        🥊  PR 한다이 깨자  결과              ║
╚══════════════════════════════════════════╝

## 📊 스코어보드

| 심사위원 | 역할 | PR 1 | PR 2 |
|---------|------|------|------|
| 📄 Judge_DOC | 문서 전문가 | ✅ **82** / 100 | 71 / 100 |
| 🔍 Judge_CODE | 코드품질 전문가 | ✅ **78** / 100 | 65 / 100 |
| 🧪 Judge_TEST | 테스트 전문가 | 55 / 100 | ✅ **70** / 100 |
| 🏆 **합계** | | **215 / 300** | 206 / 300 |

## 🏆 최종 판정

### 🎉 feat: 로그인 기능 구현 승리!
**215점** vs 206점 (점수 차: 9점)
```

## 심사 기준 상세

| 심사위원       | 주요 평가 항목                                                     |
|------------|--------------------------------------------------------------|
| Judge_DOC  | PR 제목(10점), 본문 구성(30점), 링크 품질(30점), 리뷰어 배려(20점)              |
| Judge_CODE | 구현 정확성(35점), 코드 품질(35점), 아키텍처(20점), 보안/성능(10점)               |
| Judge_TEST | 테스트 존재(20점), 테스트 품질(35점), 테스트 설계(25점), 통합테스트(10점), 커버리지(10점) |

## GitHub Token 권한

공개 레포의 PR은 Token 없이도 가능합니다.
Private 레포 또는 rate limit 방지가 필요한 경우:

- Settings → Developer Settings → Personal Access Tokens
- 권한: `repo` (read)

## 라이선스

MIT
