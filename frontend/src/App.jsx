import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { jsPDF } from "jspdf";
import { analyzeDeveloper, compareDevelopers } from "./api";

const tokens = {
  bg: "#0a0a0a",
  panel: "#111111",
  border: "#1f1f1f",
  text: "#e8ffe8",
  muted: "#8bd4ad",
  primary: "#00ff88",
  warning: "#ffcc00",
  danger: "#ff4f6d",
  radius: 0,
};

const styles = {
  app: {
    minHeight: "100vh",
    background: tokens.bg,
    color: tokens.text,
    padding: "20px",
    fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
  },
  shell: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "grid",
    gap: "16px",
  },
  header: { border: `1px solid ${tokens.border}`, padding: "16px", background: tokens.panel },
  h1: { margin: 0, fontSize: "20px", color: tokens.primary, letterSpacing: "0.6px" },
  subtitle: { marginTop: "8px", color: tokens.muted, fontSize: "13px" },
  controls: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr auto auto",
    gap: "8px",
    marginTop: "14px",
  },
  input: {
    background: "#090909",
    color: tokens.text,
    border: `1px solid ${tokens.primary}`,
    padding: "11px 12px",
    outline: "none",
    width: "100%",
  },
  button: {
    border: `1px solid ${tokens.primary}`,
    background: tokens.primary,
    color: "#001a0d",
    padding: "11px 14px",
    fontWeight: 700,
    cursor: "pointer",
    transition: "all 180ms ease",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
    gap: "10px",
  },
  card: { border: `1px solid ${tokens.border}`, background: tokens.panel, padding: "14px" },
  label: { color: tokens.muted, fontSize: "12px", marginBottom: "8px", textTransform: "uppercase" },
  value: { color: tokens.primary, fontSize: "24px", fontWeight: 700 },
  twoCol: { display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "12px" },
  list: { margin: 0, paddingLeft: "18px", lineHeight: 1.7 },
  pulseDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    display: "inline-block",
    marginRight: "8px",
    background: tokens.primary,
    boxShadow: `0 0 0 rgba(0,255,136,0.4)`,
    animation: "pulse 1.8s infinite",
  },
  skeleton: { height: "100px", border: `1px dashed ${tokens.border}`, background: "#0f0f0f" },
  footer: { color: tokens.muted, fontSize: "12px", textAlign: "right" },
  ratingTrack: {
    height: "8px",
    background: "#191919",
    border: `1px solid ${tokens.border}`,
    marginTop: "6px",
  },
  badge: {
    display: "inline-block",
    marginTop: "8px",
    padding: "4px 7px",
    border: `1px solid ${tokens.primary}`,
    color: tokens.primary,
    fontSize: "11px",
  },
  actionRow: {
    display: "flex",
    gap: "8px",
    marginTop: "10px",
    flexWrap: "wrap",
  },
};

function normalizeScore(value, maxValue) {
  if (!maxValue) return 0;
  return Math.round((Math.min(value, maxValue) / maxValue) * 100);
}

function toShortDate(isoValue) {
  if (!isoValue) return "n/a";
  return new Date(isoValue).toLocaleDateString();
}

function createPdfDocument(title) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  function ensureSpace(required = 18) {
    if (y + required > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  }

  function writeHeading(text) {
    ensureSpace(28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(text, margin, y);
    y += 22;
  }

  function writeSubHeading(text) {
    ensureSpace(20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(text, margin, y);
    y += 16;
  }

  function writeParagraph(text) {
    const value = String(text || "").trim();
    if (!value) return;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(value, maxWidth);
    lines.forEach((line) => {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 14;
    });
    y += 4;
  }

  function writeBullet(item) {
    const value = String(item || "").trim();
    if (!value) return;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(value, maxWidth - 14);
    lines.forEach((line, index) => {
      ensureSpace(14);
      const prefix = index === 0 ? "- " : "  ";
      doc.text(`${prefix}${line}`, margin, y);
      y += 14;
    });
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, margin, y);
  y += 26;

  return { doc, writeHeading, writeSubHeading, writeParagraph, writeBullet };
}

function App() {
  const [username, setUsername] = useState("");
  const [compareUsername, setCompareUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [compareData, setCompareData] = useState(null);

  const languageData = useMemo(() => data?.metrics?.topLanguages || [], [data]);
  const topRepoChartData = useMemo(
    () => (data?.repoInsights?.topStarred || []).map((repo) => ({ name: repo.name, stars: repo.stars })),
    [data]
  );
  const compareVisuals = useMemo(() => {
    if (!compareData?.users?.length) return null;
    const [left, right] = compareData.users;
    const maxRepos = Math.max(left.metrics.totalRepos, right.metrics.totalRepos, 1);
    const maxStars = Math.max(left.metrics.repoStars, right.metrics.repoStars, 1);
    const maxActivity = Math.max(left.metrics.activityEventCount, right.metrics.activityEventCount, 1);
    const maxActiveRepos = Math.max(left.metrics.activeRepoCount, right.metrics.activeRepoCount, 1);

    const ratings = compareData.users.map((user) => {
      const repoScore = normalizeScore(user.metrics.totalRepos, maxRepos);
      const starsScore = normalizeScore(user.metrics.repoStars, maxStars);
      const activityScore = normalizeScore(user.metrics.activityEventCount, maxActivity);
      const activeRepoScore = normalizeScore(user.metrics.activeRepoCount, maxActiveRepos);
      const overall = Math.round((repoScore + starsScore + activityScore + activeRepoScore) / 4);
      return {
        username: user.username,
        repoScore,
        starsScore,
        activityScore,
        activeRepoScore,
        overall,
      };
    });

    const barMetrics = [
      {
        metric: "Repositories",
        [left.username]: left.metrics.totalRepos,
        [right.username]: right.metrics.totalRepos,
      },
      {
        metric: "Stars",
        [left.username]: left.metrics.repoStars,
        [right.username]: right.metrics.repoStars,
      },
      {
        metric: "ActivityEvents",
        [left.username]: left.metrics.activityEventCount,
        [right.username]: right.metrics.activityEventCount,
      },
      {
        metric: "ActiveRepos90d",
        [left.username]: left.metrics.activeRepoCount,
        [right.username]: right.metrics.activeRepoCount,
      },
    ];

    const repoHealth = compareData.users.map((user) => ({
      username: user.username,
      active: user.repoInsights?.totals?.activeCount || 0,
      archived: user.repoInsights?.totals?.archivedCount || 0,
      openIssues: user.repoInsights?.totals?.withIssues || 0,
    }));

    return { ratings, barMetrics, repoHealth };
  }, [compareData]);

  async function onAnalyze() {
    const trimmed = username.trim();
    if (!trimmed) return;
    setLoading(true);
    setError("");
    try {
      const result = await analyzeDeveloper(trimmed);
      setData(result);
      setCompareData(null);
    } catch (e) {
      setError(e.message || "Failed to analyze developer.");
    } finally {
      setLoading(false);
    }
  }

  async function onCompare() {
    const left = username.trim();
    const right = compareUsername.trim();
    if (!left || !right) return;
    setLoading(true);
    setError("");
    try {
      const result = await compareDevelopers(left, right);
      setCompareData(result);
      setData(null);
    } catch (e) {
      setError(e.message || "Failed to compare developers.");
    } finally {
      setLoading(false);
    }
  }

  function writeSingleResumeToPdf(pdfTools, singleData) {
    const profileName = singleData.profile?.name || singleData.username;
    pdfTools.writeHeading(profileName);
    pdfTools.writeParagraph(`GitHub: ${singleData.profile?.htmlUrl || `https://github.com/${singleData.username}`}`);
    pdfTools.writeParagraph(`Location: ${singleData.profile?.location || "Not specified"}`);

    pdfTools.writeSubHeading("Professional Headline");
    pdfTools.writeParagraph(singleData.analysis?.resume?.headline || `${singleData.username} - Developer`);

    pdfTools.writeSubHeading("Professional Summary");
    pdfTools.writeParagraph(singleData.analysis?.resume?.professionalSummary || singleData.analysis?.summary || "No summary available.");

    pdfTools.writeSubHeading("Key Skills (ATS Keywords)");
    (singleData.analysis?.resume?.keySkills || []).forEach((skill) => pdfTools.writeBullet(skill));

    pdfTools.writeSubHeading("Career Highlights");
    (singleData.analysis?.resume?.highlights || []).forEach((item) => pdfTools.writeBullet(item));

    pdfTools.writeSubHeading("GitHub Metrics");
    pdfTools.writeBullet(`Public Repositories: ${singleData.metrics?.totalRepos || 0}`);
    pdfTools.writeBullet(`Total Stars: ${singleData.metrics?.repoStars || 0}`);
    pdfTools.writeBullet(`Recent Activity Events: ${singleData.metrics?.activityEventCount || 0}`);
    pdfTools.writeBullet(`Active Repositories (90d): ${singleData.metrics?.activeRepoCount || 0}`);

    pdfTools.writeSubHeading("Selected Repositories");
    ((singleData.repoInsights?.topStarred || []).slice(0, 8)).forEach((repo) =>
      pdfTools.writeBullet(`${repo.name} | ${repo.language || "Unknown"} | Stars: ${repo.stars}`)
    );
  }

  function onGenerateResume() {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    if (data) {
      const pdfTools = createPdfDocument("ATS Friendly Resume");
      writeSingleResumeToPdf(pdfTools, data);
      pdfTools.doc.save(`resume_${data.username}_${stamp}.pdf`);
      return;
    }

    if (compareData?.users?.length) {
      const pdfTools = createPdfDocument("ATS Friendly Resume Pack");
      compareData.users.forEach((userData, index) => {
        if (index > 0) pdfTools.doc.addPage();
        writeSingleResumeToPdf(pdfTools, userData);
      });
      const usernames = compareData.users.map((user) => user.username).join("_vs_");
      pdfTools.doc.save(`resume_compare_${usernames}_${stamp}.pdf`);
    }
  }

  function onExportPerfectReport() {
    const payload = compareData || data;
    if (!payload) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const pdfTools = createPdfDocument("GitHub Developer Analyzer Report");

    if (data) {
      pdfTools.writeSubHeading("Profile");
      pdfTools.writeBullet(`Username: ${data.username}`);
      pdfTools.writeBullet(`Name: ${data.profile?.name || "Not specified"}`);
      pdfTools.writeBullet(`GitHub URL: ${data.profile?.htmlUrl || `https://github.com/${data.username}`}`);
      pdfTools.writeBullet(`Generated At: ${data.generatedAt}`);

      pdfTools.writeSubHeading("Summary Metrics");
      pdfTools.writeBullet(`Repositories: ${data.metrics?.totalRepos || 0}`);
      pdfTools.writeBullet(`Stars: ${data.metrics?.repoStars || 0}`);
      pdfTools.writeBullet(`Recent Activity Events: ${data.metrics?.activityEventCount || 0}`);
      pdfTools.writeBullet(`Active Repositories (90d): ${data.metrics?.activeRepoCount || 0}`);
      pdfTools.writeBullet(`Analysis Duration: ${data.timingMs}ms`);

      pdfTools.writeSubHeading("Insights");
      pdfTools.writeParagraph(data.analysis?.summary || "No summary available.");
      (data.analysis?.strengths || []).forEach((item) => pdfTools.writeBullet(`Strength: ${item}`));
      (data.analysis?.risks || []).forEach((item) => pdfTools.writeBullet(`Risk: ${item}`));
      (data.analysis?.recommendations || []).forEach((item) => pdfTools.writeBullet(`Recommendation: ${item}`));

      pdfTools.writeSubHeading("Repository-Level Insights");
      pdfTools.writeBullet(`Sampled Repositories: ${data.repoInsights?.totals?.sampled || 0}`);
      pdfTools.writeBullet(`Active: ${data.repoInsights?.totals?.activeCount || 0}`);
      pdfTools.writeBullet(`Archived: ${data.repoInsights?.totals?.archivedCount || 0}`);
      pdfTools.writeBullet(`With Open Issues: ${data.repoInsights?.totals?.withIssues || 0}`);
      ((data.repoInsights?.topStarred || []).slice(0, 10)).forEach((repo) =>
        pdfTools.writeBullet(`Top Repo: ${repo.name} | ${repo.language || "Unknown"} | Stars: ${repo.stars}`)
      );

      pdfTools.doc.save(`github_report_${data.username}_${stamp}.pdf`);
      return;
    }

    if (compareData?.users?.length) {
      pdfTools.writeSubHeading("Compare Summary");
      pdfTools.writeBullet(`Generated At: ${compareData.generatedAt}`);
      pdfTools.writeBullet(`Analysis Duration: ${compareData.timingMs}ms`);
      (compareData.comparison?.insights || []).forEach((insight) => pdfTools.writeBullet(insight));

      compareData.users.forEach((user, index) => {
        if (index > 0) pdfTools.doc.addPage();
        pdfTools.writeHeading(`Developer: ${user.username}`);
        pdfTools.writeBullet(`Repositories: ${user.metrics?.totalRepos || 0}`);
        pdfTools.writeBullet(`Stars: ${user.metrics?.repoStars || 0}`);
        pdfTools.writeBullet(`Recent Activity Events: ${user.metrics?.activityEventCount || 0}`);
        pdfTools.writeBullet(`Active Repositories (90d): ${user.metrics?.activeRepoCount || 0}`);
        pdfTools.writeParagraph(user.analysis?.summary || "");
        ((user.repoInsights?.topStarred || []).slice(0, 8)).forEach((repo) =>
          pdfTools.writeBullet(`Top Repo: ${repo.name} | ${repo.language || "Unknown"} | Stars: ${repo.stars}`)
        );
      });

      const usernames = compareData.users.map((user) => user.username).join("_vs_");
      pdfTools.doc.save(`github_compare_report_${usernames}_${stamp}.pdf`);
    }
  }

  return (
    <main style={styles.app}>
      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(0,255,136,0.5); }
          70% { box-shadow: 0 0 0 10px rgba(0,255,136,0); }
          100% { box-shadow: 0 0 0 0 rgba(0,255,136,0); }
        }
        @media (max-width: 900px) {
          .two-col { grid-template-columns: 1fr !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          * { animation: none !important; transition: none !important; }
        }
      `}</style>
      <section style={styles.shell}>
        <header style={styles.header}>
          <h1 style={styles.h1}>GitHub Developer Analyzer</h1>
          <div style={styles.subtitle}>
            Analyze one developer or compare two developers using GitHub public data.
          </div>
          <div style={styles.controls}>
            <input
              style={styles.input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter GitHub username"
              onKeyDown={(e) => e.key === "Enter" && onAnalyze()}
            />
            <input
              style={styles.input}
              value={compareUsername}
              onChange={(e) => setCompareUsername(e.target.value)}
              placeholder="Second username (for compare)"
              onKeyDown={(e) => e.key === "Enter" && onCompare()}
            />
            <button style={styles.button} onClick={onAnalyze} disabled={loading}>
              {loading ? "Analyzing..." : "Run Analysis"}
            </button>
            <button style={styles.button} onClick={onCompare} disabled={loading}>
              {loading ? "Comparing..." : "Compare"}
            </button>
          </div>
          <div style={styles.actionRow}>
            <button style={styles.button} onClick={onExportPerfectReport} disabled={loading || (!data && !compareData)}>
              Export Full Report (PDF)
            </button>
            <button style={styles.button} onClick={onGenerateResume} disabled={loading || (!data && !compareData)}>
              Generate Resume (ATS PDF)
            </button>
          </div>
          {error ? <p style={{ color: tokens.danger }}>{error}</p> : null}
        </header>

        {loading && !data ? <div style={styles.skeleton} /> : null}

        {data ? (
          <>
            <section style={styles.statsGrid}>
              <article style={styles.card}><div style={styles.label}>Repos</div><div style={styles.value}>{data.metrics.totalRepos}</div></article>
              <article style={styles.card}><div style={styles.label}>Stars</div><div style={styles.value}>{data.metrics.repoStars}</div></article>
              <article style={styles.card}><div style={styles.label}>Recent Activity</div><div style={styles.value}>{data.metrics.activityEventCount}</div></article>
              <article style={styles.card}><div style={styles.label}>Analysis Time</div><div style={styles.value}>{data.timingMs}ms</div></article>
            </section>

            <section className="two-col" style={styles.twoCol}>
              <article style={styles.card}>
                <div style={styles.label}>Language Distribution</div>
                <div style={{ width: "100%", height: "260px" }}>
                  <ResponsiveContainer>
                    <BarChart data={languageData}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#1f1f1f" />
                      <XAxis dataKey="language" stroke="#8bd4ad" />
                      <YAxis stroke="#8bd4ad" />
                      <Tooltip />
                      <Bar dataKey="repositories" fill={tokens.primary} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </article>

              <article style={styles.card}>
                <div style={styles.label}>
                  <span style={styles.pulseDot} /> GitHub Insights
                </div>
                <p><strong>Archetype:</strong> {data.analysis.archetype}</p>
                <p><strong>Confidence:</strong> {Math.round(data.analysis.confidence * 100)}%</p>
                <p>{data.analysis.summary}</p>
                <div style={{ color: tokens.warning }}>
                  {data.fromCache ? "Result from cache (faster response)." : "Fresh analysis generated."}
                </div>
              </article>
            </section>

            <section className="two-col" style={styles.twoCol}>
              <article style={styles.card}>
                <div style={styles.label}>Strengths</div>
                <ul style={styles.list}>{data.analysis.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
                <div style={{ ...styles.label, marginTop: "14px" }}>Risks</div>
                <ul style={styles.list}>{data.analysis.risks.map((item) => <li key={item}>{item}</li>)}</ul>
              </article>
              <article style={styles.card}>
                <div style={styles.label}>Auto Resume</div>
                <h3 style={{ marginTop: 0 }}>{data.analysis.resume.headline}</h3>
                <p>{data.analysis.resume.professionalSummary}</p>
                <div style={styles.label}>Key Skills</div>
                <p>{data.analysis.resume.keySkills.join(" • ")}</p>
                <div style={styles.label}>Highlights</div>
                <ul style={styles.list}>{data.analysis.resume.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
              </article>
            </section>

            <section style={styles.card}>
              <div style={styles.label}>Recent Activity Timeline</div>
              <ul style={styles.list}>
                {data.recentActivity.slice(0, 8).map((event) => (
                  <li key={event.id}>{event.type} on {event.repo} ({new Date(event.createdAt).toLocaleDateString()})</li>
                ))}
              </ul>
            </section>

            <section className="two-col" style={styles.twoCol}>
              <article style={styles.card}>
                <div style={styles.label}>Repo Health Snapshot</div>
                <section style={styles.statsGrid}>
                  <article style={styles.card}><div style={styles.label}>Sampled</div><div style={styles.value}>{data.repoInsights?.totals?.sampled || 0}</div></article>
                  <article style={styles.card}><div style={styles.label}>Active</div><div style={styles.value}>{data.repoInsights?.totals?.activeCount || 0}</div></article>
                  <article style={styles.card}><div style={styles.label}>Archived</div><div style={styles.value}>{data.repoInsights?.totals?.archivedCount || 0}</div></article>
                  <article style={styles.card}><div style={styles.label}>With Issues</div><div style={styles.value}>{data.repoInsights?.totals?.withIssues || 0}</div></article>
                </section>
              </article>

              <article style={styles.card}>
                <div style={styles.label}>Top Starred Repositories</div>
                <div style={{ width: "100%", height: "260px" }}>
                  <ResponsiveContainer>
                    <BarChart data={topRepoChartData}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#1f1f1f" />
                      <XAxis dataKey="name" stroke="#8bd4ad" />
                      <YAxis stroke="#8bd4ad" />
                      <Tooltip />
                      <Bar dataKey="stars" fill="#45a7ff" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </article>
            </section>

            <section style={styles.card}>
              <div style={styles.label}>Recently Updated Repositories</div>
              <ul style={styles.list}>
                {(data.repoInsights?.recentlyUpdated || []).slice(0, 6).map((repo) => (
                  <li key={repo.name}>
                    {repo.name} - {repo.language || "Unknown"} - Updated {toShortDate(repo.updatedAt)} - Stars {repo.stars}
                  </li>
                ))}
              </ul>
            </section>

            <div style={styles.footer}>Targets: analysis &lt; 30s • first meaningful paint &lt; 2s</div>
          </>
        ) : null}

        {compareData ? (
          <>
            <section style={styles.statsGrid}>
              {compareVisuals.ratings.map((rating) => (
                <article style={styles.card} key={rating.username}>
                  <div style={styles.label}>{rating.username} Rating</div>
                  <div style={styles.value}>{rating.overall}/100</div>
                  <div style={styles.badge}>{rating.overall >= 80 ? "Top Performer" : rating.overall >= 60 ? "Strong Profile" : "Developing Profile"}</div>
                </article>
              ))}
            </section>

            <section className="two-col" style={styles.twoCol}>
              {compareData.users.map((user) => (
                <article style={styles.card} key={user.username}>
                  <div style={styles.label}>{user.username}</div>
                  <p><strong>Repos:</strong> {user.metrics.totalRepos}</p>
                  <p><strong>Stars:</strong> {user.metrics.repoStars}</p>
                  <p><strong>Recent Activity:</strong> {user.metrics.activityEventCount}</p>
                  <p><strong>Active Repos (90d):</strong> {user.metrics.activeRepoCount}</p>
                  <p><strong>Archetype:</strong> {user.analysis.archetype}</p>
                </article>
              ))}
            </section>

            <section style={styles.card}>
              <div style={styles.label}>Head-to-Head Metrics (Graphical View)</div>
              <div style={{ width: "100%", height: "310px" }}>
                <ResponsiveContainer>
                  <BarChart data={compareVisuals.barMetrics}>
                    <CartesianGrid strokeDasharray="2 2" stroke="#1f1f1f" />
                    <XAxis dataKey="metric" stroke="#8bd4ad" />
                    <YAxis stroke="#8bd4ad" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey={compareData.users[0].username} fill="#00ff88" />
                    <Bar dataKey={compareData.users[1].username} fill="#45a7ff" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="two-col" style={styles.twoCol}>
              {compareVisuals.ratings.map((rating) => (
                <article style={styles.card} key={`${rating.username}-scores`}>
                  <div style={styles.label}>{rating.username} Score Breakdown</div>
                  {[
                    { label: "Repo Depth", score: rating.repoScore },
                    { label: "Community Traction", score: rating.starsScore },
                    { label: "Recent Activity", score: rating.activityScore },
                    { label: "Active Repos", score: rating.activeRepoScore },
                  ].map((row) => (
                    <div key={`${rating.username}-${row.label}`} style={{ marginBottom: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span>{row.label}</span>
                        <span>{row.score}/100</span>
                      </div>
                      <div style={styles.ratingTrack}>
                        <div
                          style={{
                            height: "100%",
                            width: `${row.score}%`,
                            background: row.score >= 70 ? tokens.primary : tokens.warning,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </article>
              ))}
            </section>

            <section style={styles.card}>
              <div style={styles.label}>Comparison Insights</div>
              <ul style={styles.list}>
                {compareData.comparison.insights.map((insight) => (
                  <li key={insight}>{insight}</li>
                ))}
              </ul>
            </section>

            <section style={styles.card}>
              <div style={styles.label}>Repo Health Showdown</div>
              <div style={{ width: "100%", height: "310px" }}>
                <ResponsiveContainer>
                  <BarChart data={compareVisuals.repoHealth}>
                    <CartesianGrid strokeDasharray="2 2" stroke="#1f1f1f" />
                    <XAxis dataKey="username" stroke="#8bd4ad" />
                    <YAxis stroke="#8bd4ad" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="active" fill="#00ff88" />
                    <Bar dataKey="archived" fill="#ff4f6d" />
                    <Bar dataKey="openIssues" fill="#ffcc00" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="two-col" style={styles.twoCol}>
              {compareData.users.map((user) => (
                <article style={styles.card} key={`${user.username}-repos`}>
                  <div style={styles.label}>{user.username} Top Starred Repos</div>
                  <ul style={styles.list}>
                    {(user.repoInsights?.topStarred || []).slice(0, 5).map((repo) => (
                      <li key={`${user.username}-${repo.name}`}>
                        {repo.name} - Stars {repo.stars} - {repo.language || "Unknown"}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </section>
          </>
        ) : null}
      </section>
    </main>
  );
}

export default App;
