# PR 한다이 깨자 (pr-battle)

두 GitHub PR을 비교해 세 명의 심사위원이 점수를 매기고 승자를 가리는 도구입니다.

## 주요 커맨드

| 커맨드                           | 설명                 |
|-------------------------------|--------------------|
| `/battle <PR1_URL> <PR2_URL>` | 두 PR을 비교 심사해 승자 결정 |
| `/pr-review <PR_URL>`         | 단일 PR 품질 심사        |

## 심사위원 구성

- **Judge_DOC** 📄: PR 본문, 문서, 링크 품질 평가 (100점)
- **Judge_CODE** 🔍: 코드 구현 정확성, 품질, 아키텍처 평가 (100점)
- **Judge_TEST** 🧪: 테스트 존재 여부, 품질, 커버리지 평가 (100점)
- **총점**: 300점 만점

## 환경 변수 (.env)

```
GITHUB_TOKEN=ghp_...       # GitHub Personal Access Token (공개 PR은 불필요)
ANTHROPIC_API_KEY=sk-...   # Anthropic API Key (필수)
```

## MCP 서버 설정

`claude_desktop_config.json` 또는 `.mcp.json`에 추가:

```json
{
  "mcpServers": {
    "pr-battle": {
      "command": "node",
      "args": ["/path/to/pr-battle/mcp-server/index.js"],
      "env": {
        "GITHUB_TOKEN": "ghp_...",
        "ANTHROPIC_API_KEY": "sk-..."
      }
    }
  }
}
```

## 프로젝트 구조

```
pr-battle/
├── .claude-plugin/        # Claude Code 플러그인
│   ├── plugin.json
│   └── skills/            # /battle, /pr-review 커맨드
├── mcp-server/            # MCP 서버 (Node.js)
│   ├── index.js           # 진입점 (battle_prs, fetch_pr_info 툴 제공)
│   └── tools/
│       ├── fetch-pr.js    # GitHub API 연동
│       ├── judge.js       # 심사위원 Claude API 호출
│       └── score.js       # 점수 집계 및 결과 포매팅
└── judges/                # 심사위원 인격체 프롬프트
    ├── doc-expert.md
    ├── code-expert.md
    └── test-expert.md
```
