/**
 * judge.js
 * 세 명의 심사위원 인격체로 PR을 각각 심사합니다.
 * Anthropic API를 호출해 Judge_DOC, Judge_CODE, Judge_TEST가 독립적으로 평가합니다.
 */

import {readFileSync} from "fs";
import {fileURLToPath} from "url";
import {dirname, join} from "path";
import Anthropic from "@anthropic-ai/sdk";

const __dirname = dirname(fileURLToPath(import.meta.url));
const JUDGES_DIR = join(__dirname, "../../judges");

// 심사위원 설정
const JUDGE_CONFIGS = [
    {
        id: "doc",
        file: "doc-expert.md",
        name: "Judge_DOC",
        role: "문서 전문가",
        emoji: "📄",
    },
    {
        id: "code",
        file: "code-expert.md",
        name: "Judge_CODE",
        role: "코드품질 전문가",
        emoji: "🔍",
    },
    {
        id: "test",
        file: "test-expert.md",
        name: "Judge_TEST",
        role: "테스트 전문가",
        emoji: "🧪",
    },
];

export async function judgePR(prData, anthropicApiKey) {
    const client = new Anthropic({apiKey: anthropicApiKey});

    const prContext = buildPRContext(prData);

    // 세 심사위원이 병렬로 심사
    const results = await Promise.all(
        JUDGE_CONFIGS.map((judge) => runJudge(client, judge, prContext))
    );

    return results;
}

async function runJudge(client, judgeConfig, prContext) {
    const systemPrompt = readFileSync(
        join(JUDGES_DIR, judgeConfig.file),
        "utf-8"
    );

    const userMessage = `다음 PR을 심사해주세요.\n\n${prContext}`;

    try {
        const response = await client.messages.create({
            model: "claude-sonnet-4-6",
            max_tokens: 2000,
            system: systemPrompt,
            messages: [{role: "user", content: userMessage}],
        });

        const text = response.content[0].text;

        // JSON 추출
        const jsonMatch = text.match(/```json\n([\s\S]+?)\n```/) || text.match(/(\{[\s\S]+\})/);
        if (!jsonMatch) {
            throw new Error(`${judgeConfig.name}의 응답에서 JSON을 찾을 수 없습니다`);
        }

        const result = JSON.parse(jsonMatch[1]);
        result.emoji = judgeConfig.emoji;
        return result;
    } catch (err) {
        // 심사위원 오류 시 기본값 반환
        return {
            judge: judgeConfig.name,
            role: judgeConfig.role,
            emoji: judgeConfig.emoji,
            total: 0,
            verdict: `심사 중 오류가 발생했습니다: ${err.message}`,
            scores: {},
            strengths: [],
            weaknesses: ["심사를 완료할 수 없었습니다"],
            error: true,
        };
    }
}

function buildPRContext(pr) {
    return `## PR 정보
- **URL**: ${pr.url}
- **제목**: ${pr.title}
- **작성자**: ${pr.author}
- **상태**: ${pr.state}
- **변경 통계**: +${pr.stats.additions} / -${pr.stats.deletions} (파일 ${pr.stats.changed_files}개, 커밋 ${pr.stats.commits}개)
- **라벨**: ${pr.labels.length > 0 ? pr.labels.join(", ") : "없음"}
- **이슈 연결**: ${pr.has_linked_issue ? "있음" : "없음"}

## PR 본문
${pr.body}

## 변경된 파일 목록
${pr.files.map((f) => `- ${f.status}: ${f.filename} (+${f.additions}/-${f.deletions})`).join("\n")}

## 링크된 URL
${pr.linked_urls.length > 0 ? pr.linked_urls.join("\n") : "없음"}

## Diff (일부)
\`\`\`diff
${pr.diff}
\`\`\``;
}
