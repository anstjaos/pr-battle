/**
 * score.js
 * 두 PR의 심사 결과를 집계하고 최종 판정을 내립니다.
 */

export function aggregateResults(pr1Data, pr1Judgments, pr2Data, pr2Judgments) {
    const pr1Score = calcTotal(pr1Judgments);
    const pr2Score = calcTotal(pr2Judgments);

    const winner = pr1Score > pr2Score ? "PR_1" : pr2Score > pr1Score ? "PR_2" : "DRAW";

    return {
        pr1: {
            url: pr1Data.url,
            title: pr1Data.title,
            total: pr1Score,
            judgments: pr1Judgments,
        },
        pr2: {
            url: pr2Data.url,
            title: pr2Data.title,
            total: pr2Score,
            judgments: pr2Judgments,
        },
        winner,
        score_gap: Math.abs(pr1Score - pr2Score),
        summary: buildSummary(winner, pr1Data, pr1Score, pr2Data, pr2Score, pr1Judgments, pr2Judgments),
    };
}

function calcTotal(judgments) {
    return judgments.reduce((sum, j) => sum + (j.total || 0), 0);
}

export function formatResult(result) {
    const {pr1, pr2, winner, score_gap, summary} = result;
    const maxScore = 300;

    const lines = [];

    lines.push("╔══════════════════════════════════════════╗");
    lines.push("║        🥊  PR 한다이 깨자  결과          ║");
    lines.push("╚══════════════════════════════════════════╝");
    lines.push("");

    // 스코어보드
    lines.push("## 📊 스코어보드");
    lines.push("");
    lines.push(`**PR 1**: ${pr1.title}`);
    lines.push(`> ${pr1.url}`);
    lines.push("");
    lines.push(`**PR 2**: ${pr2.title}`);
    lines.push(`> ${pr2.url}`);
    lines.push("");
    lines.push("| 심사위원 | 역할 | PR 1 | PR 2 |");
    lines.push("|---------|------|------|------|");

    for (let i = 0; i < pr1.judgments.length; i++) {
        const j1 = pr1.judgments[i];
        const j2 = pr2.judgments[i];
        const winner1 = j1.total >= j2.total ? "✅" : "  ";
        const winner2 = j2.total > j1.total ? "✅" : "  ";
        lines.push(`| ${j1.emoji} ${j1.judge} | ${j1.role} | ${winner1} **${j1.total}** / 100 | ${winner2} **${j2.total}** / 100 |`);
    }

    lines.push(`| 🏆 **합계** | | **${pr1.total} / ${maxScore}** | **${pr2.total} / ${maxScore}** |`);
    lines.push("");

    // 최종 판정
    lines.push("## 🏆 최종 판정");
    lines.push("");
    if (winner === "DRAW") {
        lines.push("### 🤝 무승부!");
        lines.push(`두 PR 모두 **${pr1.total}점**으로 동점입니다.`);
    } else {
        const winnerPR = winner === "PR_1" ? pr1 : pr2;
        const loserPR = winner === "PR_1" ? pr2 : pr1;
        lines.push(`### 🎉 ${winnerPR.title} 승리!`);
        lines.push(`**${winnerPR.total}점** vs ${loserPR.total}점 (점수 차: ${score_gap}점)`);
    }
    lines.push("");
    lines.push(summary);
    lines.push("");

    // 각 심사위원 상세 평가
    lines.push("---");
    lines.push("");
    lines.push("## 📋 심사위원별 상세 평가");
    lines.push("");

    for (let i = 0; i < pr1.judgments.length; i++) {
        const j1 = pr1.judgments[i];
        const j2 = pr2.judgments[i];

        lines.push(`### ${j1.emoji} ${j1.judge} (${j1.role})`);
        lines.push("");
        lines.push(`**PR 1** (${j1.total}점): ${j1.verdict}`);
        if (j1.strengths?.length) lines.push(`- 강점: ${j1.strengths.join(" / ")}`);
        if (j1.weaknesses?.length) lines.push(`- 약점: ${j1.weaknesses.join(" / ")}`);
        lines.push("");
        lines.push(`**PR 2** (${j2.total}점): ${j2.verdict}`);
        if (j2.strengths?.length) lines.push(`- 강점: ${j2.strengths.join(" / ")}`);
        if (j2.weaknesses?.length) lines.push(`- 약점: ${j2.weaknesses.join(" / ")}`);
        lines.push("");
    }

    return lines.join("\n");
}

function buildSummary(winner, pr1Data, pr1Score, pr2Data, pr2Score, j1, j2) {
    if (winner === "DRAW") {
        return "두 PR이 동점으로, 팀 내 논의를 통해 결정하는 것을 권장합니다.";
    }

    const winnerTitle = winner === "PR_1" ? pr1Data.title : pr2Data.title;
    const gap = Math.abs(pr1Score - pr2Score);

    if (gap >= 60) return `${winnerTitle}이(가) 압도적인 차이로 승리했습니다. 심사위원 전원이 우수함을 인정했습니다.`;
    if (gap >= 30) return `${winnerTitle}이(가) 명확한 차이로 승리했습니다.`;
    return `${winnerTitle}이(가) 근소한 차이로 승리했습니다. 두 PR 모두 일정 수준 이상의 품질을 보였습니다.`;
}
