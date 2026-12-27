/**
 * UNCOVER - Cosmic Editorial Landing Page (Phase 5)
 * Inspired by spatial editorial storytelling with GSAP ScrollTrigger reveals,
 * Framer Motion hover states, custom astronaut/planet SVG, and 4-agent showcase.
 */

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ShieldCheck, Globe, GitCompare, FileText, Sparkles } from 'lucide-react';
import { CosmicAstronautHeroSvg, AgentEmblemSvg } from '../assets/CosmicIllustrations.jsx';
import { AGENT_DEFS } from '../context/ResearchContext.jsx';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const rootRef = useRef(null);
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out'
      });

      gsap.utils.toArray('.scroll-reveal-card').forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handleQuickLaunch = (e) => {
    e.preventDefault();
    const cleaned = quickQuery.trim();
    if (!cleaned) {
      navigate('/workspace');
      return;
    }
    navigate(`/workspace?query=${encodeURIComponent(cleaned)}`);
  };

  return (
    <div ref={rootRef}>
      {/* 1. FULL-SCREEN COSMIC HERO */}
      <section style={{ padding: '56px 0 84px', position: 'relative' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 48,
            alignItems: 'center'
          }}
        >
          <div>
            <div
              className="hero-stagger status-pill status-lime"
              style={{ marginBottom: 20 }}
            >
              <Sparkles size={13} />
              MULTI-AGENT RESEARCH &amp; FACT-CHECKING
            </div>

            <h1
              className="hero-stagger"
              style={{
                fontSize: 'clamp(2.4rem, 5vw, 4.1rem)',
                fontWeight: 700,
                lineHeight: 1.05,
                marginBottom: 18
              }}
            >
              Explore Beyond{' '}
              <span style={{ color: 'var(--accent-lime)' }}>Surface-Level</span>{' '}
              Answers.
            </h1>

            <p
              className="hero-stagger"
              style={{
                fontSize: '1.12rem',
                color: 'var(--text-secondary)',
                maxWidth: 540,
                marginBottom: 28
              }}
            >
              Four autonomous AI agents investigate live web evidence, corroborate every claim, expose methodological contradictions, and compile citation-backed dossiers.
            </p>

            {/* Quick Launch Search Bar */}
            <form
              onSubmit={handleQuickLaunch}
              className="hero-stagger"
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: 'var(--radius-full)',
                padding: '6px 6px 6px 18px',
                maxWidth: 580,
                marginBottom: 22
              }}
            >
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Enter a topic, claim, or research question..."
                aria-label="Quick research query"
                style={{
                  flex: 1,
                  minWidth: 200,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.95rem'
                }}
              />
              <button type="submit" className="btn btn-lime">
                Launch Research
                <ArrowRight size={16} />
              </button>
            </form>

            <div
              className="hero-stagger"
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 18,
                fontSize: '0.84rem',
                color: 'var(--text-muted)'
              }}
            >
              <span>✓ Live Tavily Web Grounding</span>
              <span>✓ Gemini Structured Verification</span>
              <span>✓ MongoDB Persistent Dossiers</span>
            </div>
          </div>

          <motion.div
            className="hero-stagger"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            style={{ display: 'flex', justifyContent: 'center' }}
          >
            <CosmicAstronautHeroSvg />
          </motion.div>
        </div>
      </section>

      {/* 2. FOUR-AGENT SYSTEM */}
      <section style={{ padding: '72px 0', borderTop: '1px solid var(--border-subtle)', background: 'rgba(12, 18, 34, 0.55)' }}>
        <div className="container">
          <div style={{ maxWidth: 660, marginBottom: 42 }}>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-blue)', letterSpacing: '0.08em' }}>
              AUTONOMOUS PIPELINE
            </span>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.5rem)', marginTop: 8, marginBottom: 10 }}>
              Four specialized agents. One transparent investigation.
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Each stage executes sequentially, passing structured citations and evidence matrices without fabricating missing facts.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 20
            }}
          >
            {AGENT_DEFS.map((agent) => (
              <motion.article
                key={agent.id}
                whileHover={{ y: -4 }}
                className="cosmic-card scroll-reveal-card"
                style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <AgentEmblemSvg agentKey={agent.stepKey} />
                  <span className="mono" style={{ fontSize: '0.78rem', color: agent.accent, fontWeight: 700 }}>
                    UNIT {agent.number}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.18rem' }}>{agent.title}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', flex: 1 }}>
                  {agent.role}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS & KEY CAPABILITIES */}
      <section style={{ padding: '72px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 46px' }}>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent-lime)', letterSpacing: '0.08em' }}>
              EVIDENCE-FIRST ARCHITECTURE
            </span>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginTop: 8 }}>
              From raw query to verified research publication
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 20,
              marginBottom: 48
            }}
          >
            <div className="cosmic-card scroll-reveal-card" style={{ padding: 24 }}>
              <Globe size={22} color="#6C9BFF" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>1. Live Source Discovery</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Tavily retrieves real web URLs, publishers, snippets, and topic visuals—never invented citations.
              </p>
            </div>
            <div className="cosmic-card scroll-reveal-card" style={{ padding: 24 }}>
              <ShieldCheck size={22} color="#D7FF3C" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>2. Strict Claim Verification</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Claims are tested strictly against collected snippets and tagged Supported, Partial, Contradicted, or Insufficient.
              </p>
            </div>
            <div className="cosmic-card scroll-reveal-card" style={{ padding: 24 }}>
              <GitCompare size={22} color="#9D8CFF" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>3. Discrepancy Detection</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                ConflictAnalystAgent highlights timeframe gaps, measurement differences, and opposing evidence.
              </p>
            </div>
            <div className="cosmic-card scroll-reveal-card" style={{ padding: 24 }}>
              <FileText size={22} color="#5CE0A0" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>4. Interactive Dossier</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Explore data-backed charts, source links, and export clean PDF or Markdown reports saved to MongoDB.
              </p>
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link to="/workspace" className="btn btn-lime btn-lg">
              Open Research Workspace
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
