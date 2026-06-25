/**
 * fetch-pr.js
 * GitHub API를 통해 PR 정보를 가져옵니다.
 * PR URL, diff, 파일 목록, 링크된 이슈까지 한번에 수집합니다.
 */

export async function fetchPR(prUrl, githubToken) {
    const parsed = parsePRUrl(prUrl);
    if (!parsed) {
        throw new Error(`유효하지 않은 PR URL입니다: ${prUrl}`);
    }

    const {owner, repo, number} = parsed;
    const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "pr-battle-mcp/1.0",
    };
    if (githubToken) {
        headers["Authorization"] = `Bearer ${githubToken}`;
    }

    const [prData, diffData, filesData, commentsData] = await Promise.all([
        githubFetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${number}`, headers),
        githubFetchText(`https://api.github.com/repos/${owner}/${repo}/pulls/${number}`, {
            ...headers,
            Accept: "application/vnd.github.diff",
        }),
        githubFetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${number}/files`, headers),
        githubFetch(`https://api.github.com/repos/${owner}/${repo}/issues/${number}/comments`, headers),
    ]);

    // PR 본문에서 링크 추출
    const linkedUrls = extractLinks(prData.body || "");

    // diff 크기 제한 (너무 크면 앞부분만)
    const diffSummary = diffData.length > 20000
        ? diffData.slice(0, 20000) + "\n\n... (diff truncated, too large)"
        : diffData;

    return {
        url: prUrl,
        number,
        title: prData.title,
        state: prData.state,
        author: prData.user?.login,
        created_at: prData.created_at,
        updated_at: prData.updated_at,
        body: prData.body || "(PR 본문 없음)",
        linked_urls: linkedUrls,
        stats: {
            additions: prData.additions,
            deletions: prData.deletions,
            changed_files: prData.changed_files,
            commits: prData.commits,
        },
        labels: prData.labels?.map((l) => l.name) || [],
        files: filesData.map((f) => ({
            filename: f.filename,
            status: f.status,
            additions: f.additions,
            deletions: f.deletions,
        })),
        diff: diffSummary,
        comments_count: commentsData.length,
        has_linked_issue: !!(prData.body && /(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#\d+/i.test(prData.body)),
    };
}

function parsePRUrl(url) {
    // https://github.com/owner/repo/pull/123
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
    if (!match) return null;
    return {owner: match[1], repo: match[2], number: parseInt(match[3])};
}

async function githubFetch(url, headers) {
    const res = await fetch(url, {headers});
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`GitHub API 오류 (${res.status}): ${err}`);
    }
    return res.json();
}

async function githubFetchText(url, headers) {
    const res = await fetch(url, {headers});
    if (!res.ok) {
        return "(diff를 가져올 수 없습니다)";
    }
    return res.text();
}

function extractLinks(text) {
    const urlRegex = /https?:\/\/[^\s\)]+/g;
    return [...new Set(text.match(urlRegex) || [])];
}
