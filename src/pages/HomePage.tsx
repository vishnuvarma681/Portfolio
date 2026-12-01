import { useEffect, useState } from 'react';
import { HeroSection } from '../sections/HeroSection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { AboutSection } from '../sections/AboutSection';
import { SkillsSection } from '../sections/SkillsSection';
import { CodeConsistencySection } from '../sections/CodeConsistencySection';
import { CredentialsSection } from '../sections/CredentialsSection';
import { ContactSection } from '../sections/ContactSection';
import { ThemeMode } from '../hooks/useTheme';
import { fetchGitHubStats, fetchLeetCodeStats } from '../services/portfolioApi';
import { GitHubStatsResponse, LeetCodeStatsResponse } from '../types/portfolio';

interface HomePageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function HomePage({ theme, onToggleTheme }: HomePageProps) {
  const [github, setGithub] = useState<GitHubStatsResponse | null>(null);
  const [leetcode, setLeetcode] = useState<LeetCodeStatsResponse | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  
const loadMetrics = async () => {
  setLoadingMetrics(true);
  setMetricsError(null);

  const [githubResult, leetcodeResult] = await Promise.allSettled([
    fetchGitHubStats(),
    fetchLeetCodeStats(),
  ]);

  if (githubResult.status === 'fulfilled') {
    setGithub(githubResult.value);
  } else {
    setGithub(null);
  }

  if (leetcodeResult.status === 'fulfilled') {
    setLeetcode(leetcodeResult.value);
  } else {
    setLeetcode(null);
  }

  if (githubResult.status === 'rejected') {
    setMetricsError('GitHub repositories are currently unavailable.');
  } else if (leetcodeResult.status === 'rejected') {
    setMetricsError('Unable to load LeetCode statistics.');
  }

  setLoadingMetrics(false);
};


  useEffect(() => {
    loadMetrics();
  }, []);

  return (
    <main>
      <HeroSection theme={theme} onToggleTheme={onToggleTheme} />
      <ProjectsSection />
      <AboutSection />
      <SkillsSection />
      <CodeConsistencySection
        leetcode={leetcode}
        github={github}
        loading={loadingMetrics}
        error={metricsError}
        onRefresh={loadMetrics}
      />
      <CredentialsSection />
      <ContactSection />
    </main>
  );
}
