#!/usr/bin/env node
/**
 * PR 한다이 깨자 — MCP Server
 *
 * 두 개의 GitHub PR을 비교해 3명의 심사위원이 점수를 매기고 승자를 가립니다.
 *
 * Tools:
 *   - battle_prs: PR 두 개를 비교해 최종 결과 반환
 *   - fetch_pr_info: 단일 PR 정보 조회
 */

import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";
import {config} from "dotenv";
import {fetchPR} from "./tools/fetch-pr.js";
import {judgePR} from "./tools/judge.js";
import {aggregateResults, formatResult} from "./tools/score.js";

// .env 로드 (없어도 무방)
config();

const server = new McpServer({
    name: "pr-battle",
    version: "1.0.0",
    description: "두 GitHub PR을 비교해 승자를 가리는 심사 도구",
});

/**
 * Tool: battle_prs
 * 두 PR을 완전히 비교해 최종 판정 결과를 반환합니다.
 */
server.tool(
    "battle_prs",
    "두 개의 GitHub PR을 비교해 문서/코드품질/테스트 세 가지 기준으로 심사하고 승자를 결정합니다.",
    {
        pr1_url: z.string().describe("첫 번째 PR의 GitHub URL (예: https://github.com/owner/repo/pull/123)"),
        pr2_url: z.string().describe("두 번째 PR의 GitHub URL"),
        github_token: z.string().optional().describe("GitHub Personal Access Token (없으면 .env의 GITHUB_TOKEN 사용)"),
        anthropic_api_key: z.string().optional().describe("Anthropic API Key (없으면 환경변수 ANTHROPIC_API_KEY 사용)"),
    },
    async ({pr1_url, pr2_url, github_token, anthropic_api_key}) => {
        const ghToken = github_token || process.env.GITHUB_TOKEN;
        const anthropicKey = anthropic_api_key || process.env.ANTHROPIC_API_KEY;

        if (!anthropicKey) {
            return {
                content: [{type: "text", text: "❌ ANTHROPIC_API_KEY가 필요합니다. .env 파일이나 인자로 전달해주세요."}],
                isError: true,
            };
        }

        try {
            // 1. 두 PR 정보 병렬 fetch
            console.error(`[pr-battle] PR 정보를 가져오는 중...`);
            const [pr1Data, pr2Data] = await Promise.all([
                fetchPR(pr1_url, ghToken),
                fetchPR(pr2_url, ghToken),
            ]);

            // 2. 각 PR을 세 심사위원이 병렬로 심사
            console.error(`[pr-battle] 심사위원들이 심사 중...`);
            const [pr1Judgments, pr2Judgments] = await Promise.all([
                judgePR(pr1Data, anthropicKey),
                judgePR(pr2Data, anthropicKey),
            ]);

            // 3. 집계 및 포매팅
            const result = aggregateResults(pr1Data, pr1Judgments, pr2Data, pr2Judgments);
            const formatted = formatResult(result);

            return {
                content: [{type: "text", text: formatted}],
            };
        } catch (err) {
            return {
                content: [{type: "text", text: `❌ 오류가 발생했습니다:\n${err.message}`}],
                isError: true,
            };
        }
    }
);

/**
 * Tool: fetch_pr_info
 * 단일 PR 정보를 조회합니다.
 */
server.tool(
    "fetch_pr_info",
    "GitHub PR 한 개의 정보(제목, 본문, diff, 파일 목록 등)를 가져옵니다.",
    {
        pr_url: z.string().describe("PR의 GitHub URL"),
        github_token: z.string().optional().describe("GitHub Personal Access Token"),
    },
    async ({pr_url, github_token}) => {
        const ghToken = github_token || process.env.GITHUB_TOKEN;

        try {
            const prData = await fetchPR(pr_url, ghToken);
            const summary = `## PR 정보: ${prData.title}

- **URL**: ${prData.url}
- **작성자**: ${prData.author}
- **상태**: ${prData.state}
- **변경**: +${prData.stats.additions} / -${prData.stats.deletions} (파일 ${prData.stats.changed_files}개)
- **라벨**: ${prData.labels.join(", ") || "없음"}
- **이슈 연결**: ${prData.has_linked_issue ? "있음" : "없음"}

### 본문
${prData.body}

### 변경 파일
${prData.files.map((f) => `- ${f.filename} (${f.status})`).join("\n")}`;

            return {content: [{type: "text", text: summary}]};
        } catch (err) {
            return {
                content: [{type: "text", text: `❌ PR을 가져올 수 없습니다: ${err.message}`}],
                isError: true,
            };
        }
    }
);

// 서버 시작
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[pr-battle] MCP 서버가 시작됐습니다.");
