/**
 * UNCOVER - Scroll-Driven Space Editorial Landing Page (Fourth Pass)
 * Enhances all 6 scenes with layered satellites, miniature asteroids, orbital rings,
 * rotating geometric structures, dual-layer cloud light/shadows, sequential agent nodes,
 * spacecraft trails, evidence fragments, and closing orbital rig — driven by GSAP ScrollTrigger.
 */

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';
import astronautImg from '../assets/images/astronaut-explorer.jpg';
import cloudImg from '../assets/images/cloud-atmosphere.jpg';
import asteroidImg from '../assets/images/asteroid-rock.jpg';
import spacecraftImg from '../assets/images/spacecraft-lime.jpg';
import { AGENT_DEFS } from '../context/ResearchContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { DEMO_DATASETS } from '../utils/demoDatasets.js';
import '../styles/landing.css';

gsap.registerPlugin(ScrollTrigger);

const AGENT_CONTRACTS = {
  research: {
    input: 'Research inquiry + depth parameter',
    output: 'Normalized web sources, domain metadata, atomic claims',
    guarantee: 'Preserves live Tavily provenance; never fabricates URLs.'
  },
  factChecker: {
    input: 'Extracted claims + source evidence snippets',
    output: 'Verdicts (Supported, Partial, Contradicted, Insufficient)',
    guarantee: 'Cites verbatim quotes and refuses certainty when evidence is absent.'
  },
  conflictAnalyst: {
    input: 'Fact-checked claims + opposing source pairs',
    output: 'Side-by-side disagreement matrix + consensus rating',
    guarantee: 'Exposes methodological divergence instead of forcing false agreement.'
  },
  reportGenerator: {
    input: 'Verified claims + conflicts + citations',
    output: 'Structured dossier archived to MongoDB Atlas',
    guarantee: 'Preserves partial outputs cleanly if downstream APIs throttle.'
  }
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Decompose',
    desc: 'Break complex questions into testable claims and targeted search branches.'
  },
  {
    num: '02',
    title: 'Ground',
    desc: 'Retrieve authoritative web evidence with publisher domains via Tavily.'
  },
  {
    num: '03',
    title: 'Cross-Check',
    desc: 'Weigh supporting and contradicting snippets across independent sources.'
  },
  {
    num: '04',
    title: 'Publish',
    desc: 'Synthesize findings, conflicts, and citations into a persistent dossier.'
  }
];

const PROBLEM_POINTS = [
  {
    num: '01',
    title: 'Synthetic volume outpaces verification',
    text: 'Single-pass AI summaries blend verified data with ungrounded claims, hiding where certainty ends.'
  },
  {
    num: '02',
    title: 'Selective citations mask disagreement',
    text: 'Conventional search ranks popularity over contradiction, omitting methodology gaps.'
  },
  {
    num: '03',
    title: 'Answers without audit trails',
    text: 'Serious investigation requires inspectable quotes, source links, and honest uncertainty.'
  }
];

function SatelliteGlyph({ className }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="26" y="24" width="12" height="16" stroke="#C5CEE0" strokeWidth="1.4" />
      <rect x="6" y="26" width="16" height="12" stroke="#6C9BFF" strokeWidth="1.2" />
      <rect x="42" y="26" width="16" height="12" stroke="#6C9BFF" strokeWidth="1.2" />
      <line x1="22" y1="32" x2="26" y2="32" stroke="#C5CEE0" strokeWidth="1.2" />
      <line x1="38" y1="32" x2="42" y2="32" stroke="#C5CEE0" strokeWidth="1.2" />
      <circle cx="32" cy="18" r="2" fill="#D7FF3C" />
    </svg>
  );
}

export default function LandingPage() {
  const rootRef = useRef(null);
  const lastAgentIdxRef = useRef(0);
  const { isAuthenticated } = useAuth();
  const [activeAgentIdx, setActiveAgentIdx] = useState(0);
  const [dossierTab, setDossierTab] = useState('claims');

  const selectAgent = (idx) => {
    lastAgentIdxRef.current = idx;
    setActiveAgentIdx(idx);
  };

  const demoSample = DEMO_DATASETS[0];
  const activeAgent = AGENT_DEFS[activeAgentIdx] || AGENT_DEFS[0];
  const activeContract = activeAgent ? AGENT_CONTRACTS[activeAgent.stepKey] : null;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // Global scroll progress bar
      gsap.to('.sc-scroll-progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.2
        }
      });

      // Initial above-the-fold entrance
      gsap.from('.hero-line-reveal', {
        y: 34,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out'
      });

      const mm = gsap.matchMedia();

      // DESKTOP (>= 901px): Full pinned + scrubbed cinematic sequences
      mm.add('(min-width: 901px)', () => {
        const heroTl = gsap.timeline({
          scrollTrigger: {
            trigger: '.sc-hero',
            start: 'top top',
            end: '+=95%',
            scrub: 0.75,
            pin: true,
            anticipatePin: 1
          }
        });

        heroTl
          .to('.hero-astronaut-motion', { scale: 1.16, y: -70, x: -20, ease: 'none' }, 0)
          .to('.hero-chrome-motion', { x: 180, y: -150, rotation: 140, scale: 1.22, ease: 'none' }, 0)
          .to('.hero-orbital-motion', { rotation: -95, scale: 1.18, x: 150, y: -120, ease: 'none' }, 0)
          .to('.hero-asteroid-motion', { x: 260, y: -210, rotation: 85, scale: 1.15, ease: 'none' }, 0)
          .to('.hero-mini-1-motion', { x: 190, y: -130, rotation: 120, ease: 'none' }, 0)
          .to('.hero-mini-2-motion', { x: -160, y: -90, rotation: -95, ease: 'none' }, 0)
          .to('.hero-sat-1-motion', { x: -140, y: 80, rotation: 36, ease: 'none' }, 0)
          .to('.hero-sat-2-motion', { x: 120, y: -110, rotation: -28, ease: 'none' }, 0)
          .to('.hero-bg-craft-motion', { x: -130, y: 40, scale: 1.08, ease: 'none' }, 0)
          .to('.hero-particles-motion', { y: 55, ease: 'none' }, 0)
          .to('.hero-split-1', { x: -75, opacity: 0.35, ease: 'none' }, 0.1)
          .to('.hero-split-2', { x: 95, opacity: 0.35, ease: 'none' }, 0.1)
          .to('.hero-split-3', { y: -45, scale: 1.06, ease: 'none' }, 0.1)
          .to('.sc-hero-footer', { y: -28, opacity: 0.15, ease: 'none' }, 0.45);

        // Scene 3: Pinned 4-Agent Scroll Sequence
        const agentsTl = gsap.timeline({
          scrollTrigger: {
            trigger: '.sc-agents',
            start: 'top top',
            end: '+=160%',
            scrub: 0.6,
            pin: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              const idx = Math.min(3, Math.floor(self.progress * 3.99));
              if (idx !== lastAgentIdxRef.current) {
                lastAgentIdxRef.current = idx;
                setActiveAgentIdx(idx);
              }
            }
          }
        });

        agentsTl
          .to('.agents-chrome-motion', { x: -160, y: 150, rotation: 190, scale: 1.2, ease: 'none' }, 0)
          .to('.agents-orbital-motion', { x: -150, y: 140, rotation: -220, scale: 1.15, ease: 'none' }, 0);
      });

      // MOBILE (<= 900px): Simplified non-pinned scrubbed parallax
      mm.add('(max-width: 900px)', () => {
        gsap.to('.hero-astronaut-motion', {
          y: -55,
          scale: 1.05,
          ease: 'none',
          scrollTrigger: {
            trigger: '.sc-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6
          }
        });
      });

      // Scene 2: Cloud layers, light beams, shadow sweep, particles & dark fade
      const cloudsTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.sc-clouds',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.8
        }
      });

      cloudsTl
        .fromTo('.clouds-bg-motion', { y: -60, scale: 1.02 }, { y: 85, scale: 1.12, ease: 'none' }, 0)
        .fromTo('.clouds-mist-motion', { y: 40 }, { y: -70, ease: 'none' }, 0)
        .fromTo('.clouds-beams-motion', { x: -70, opacity: 0.35 }, { x: 80, opacity: 0.85, ease: 'none' }, 0)
        .fromTo('.clouds-shadow-motion', { x: -90 }, { x: 110, ease: 'none' }, 0)
        .fromTo('.clouds-particles-motion', { y: 50 }, { y: -85, ease: 'none' }, 0)
        .to('.clouds-dark-fade-el', { opacity: 0.82, ease: 'none' }, 0.68);

      gsap.from('.clouds-title-clip', {
        clipPath: 'inset(0 0 100% 0)',
        y: 30,
        ease: 'none',
        scrollTrigger: {
          trigger: '.sc-clouds',
          start: 'top 78%',
          end: 'top 30%',
          scrub: 0.6
        }
      });

      gsap.utils.toArray('.sc-clouds-item').forEach((item, idx) => {
        gsap.from(item, {
          x: idx % 2 === 0 ? -56 : 56,
          opacity: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: item,
            start: 'top 88%',
            end: 'top 56%',
            scrub: 0.6
          }
        });
      });

      // Scene 4: Spacecraft flight, escort probe, multi-asteroids, radar & signal pulse
      const passageTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.sc-passage',
          start: 'top 82%',
          end: 'bottom 22%',
          scrub: 0.85
        }
      });

      passageTl
        .fromTo(
          '.spacecraft-flight',
          { x: -160, y: 36, rotation: -6, scale: 0.88 },
          { x: 160, y: -64, rotation: 5, scale: 1.08, ease: 'none' },
          0
        )
        .fromTo(
          '.passage-probe-motion',
          { x: -120, y: 18, rotation: -12 },
          { x: 180, y: -54, rotation: 22, ease: 'none' },
          0
        )
        .fromTo(
          '.passage-asteroid-motion',
          { x: 70, y: -40, rotation: 0 },
          { x: -200, y: 150, rotation: -120, ease: 'none' },
          0
        )
        .fromTo(
          '.passage-asteroid-l-motion',
          { x: -60, y: 50, rotation: 0 },
          { x: 160, y: -110, rotation: 95, ease: 'none' },
          0
        )
        .fromTo(
          '.passage-debris-motion',
          { x: 40, y: 30, rotation: 0 },
          { x: -130, y: -90, rotation: -145, ease: 'none' },
          0
        )
        .to('.passage-radar-motion', { rotation: 110, scale: 1.1, ease: 'none' }, 0)
        .to('.passage-spine-fill', { scaleX: 1, ease: 'none' }, 0.15)
        .to('.passage-pulse-dot', { left: '98%', ease: 'none' }, 0.15)
        .from(
          '.passage-step-item',
          { y: 30, opacity: 0.2, stagger: 0.15, ease: 'none' },
          0.15
        );

      // Scene 5: Dossier assembly, scan highlight & floating fragments
      gsap.from('.dossier-panel-scroll', {
        y: 55,
        scale: 0.96,
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: {
          trigger: '.sc-dossier-band',
          start: 'top 84%',
          end: 'top 34%',
          scrub: 0.7
        }
      });

      gsap.fromTo(
        '.dossier-scan-motion',
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.sc-dossier-band',
            start: 'top 72%',
            end: 'top 28%',
            scrub: 0.6
          }
        }
      );

      gsap.to('.dossier-frag-1-motion', {
        y: -46,
        x: -24,
        ease: 'none',
        scrollTrigger: {
          trigger: '.sc-dossier-band',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7
        }
      });

      gsap.to('.dossier-frag-2-motion', {
        y: 42,
        x: 28,
        ease: 'none',
        scrollTrigger: {
          trigger: '.sc-dossier-band',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7
        }
      });

      // Scene 6: Closing typography, orbital rig & background asteroids/sphere
      const finalTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.sc-final',
          start: 'top 85%',
          end: 'bottom bottom',
          scrub: 0.8
        }
      });

      finalTl
        .from('.final-title-scroll', { y: 48, scale: 0.94, opacity: 0.2, ease: 'none' }, 0)
        .to('.final-chrome-motion', { x: 140, y: -90, rotation: 90, ease: 'none' }, 0)
        .to('.final-orbital-motion', { rotation: 85, scale: 1.08, ease: 'none' }, 0)
        .to('.final-asteroid-motion', { x: -130, y: 75, rotation: -65, ease: 'none' }, 0);
    }, rootRef);

    const onLoadRefresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoadRefresh);

    return () => {
      window.removeEventListener('load', onLoadRefresh);
      ctx.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="landing-root">
      <div className="sc-scroll-progress" aria-hidden="true" />

      {/* SCENE 1: ENTER THE UNKNOWN */}
      <section className="sc-hero" aria-label="Enter the Unknown">
        {/* Distant particles & light rays */}
        <svg className="hero-particles-layer hero-particles-motion" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="190" cy="160" r="1.5" fill="#F4F6FB" />
          <circle cx="420" cy="95" r="1.2" fill="#D7FF3C" opacity="0.7" />
          <circle cx="640" cy="240" r="1.4" fill="#6C9BFF" />
          <circle cx="880" cy="140" r="1.1" fill="#F4F6FB" />
          <circle cx="1140" cy="210" r="1.6" fill="#C5CEE0" />
          <circle cx="1310" cy="390" r="1.2" fill="#D7FF3C" opacity="0.6" />
          <circle cx="280" cy="560" r="1.4" fill="#9D8CFF" />
          <circle cx="740" cy="690" r="1.3" fill="#F4F6FB" />
        </svg>
        <div className="hero-light-rays" aria-hidden="true" />

        {/* Distant spacecraft silhouette */}
        <img src={spacecraftImg} alt="" aria-hidden="true" width={1344} height={756} className="hero-bg-spacecraft hero-bg-craft-motion" loading="eager" decoding="async" />

        {/* Chrome sphere + rotating geometric orbital rings */}
        <svg className="hero-orbital-rings hero-orbital-motion" viewBox="0 0 360 360" fill="none" aria-hidden="true">
          <circle cx="180" cy="180" r="158" stroke="rgba(197,206,224,0.22)" strokeWidth="1" strokeDasharray="5 7" />
          <ellipse cx="180" cy="180" rx="170" ry="72" transform="rotate(-24 180 180)" stroke="rgba(215,255,60,0.34)" strokeWidth="1.2" />
          <polygon points="180,18 188,32 172,32" fill="#D7FF3C" opacity="0.75" />
        </svg>
        <div className="chrome-sphere sc-hero-chrome hero-chrome-motion" aria-hidden="true" />

        {/* Independent satellites & miniature asteroids */}
        <SatelliteGlyph className="hero-satellite-1 hero-sat-1-motion" />
        <SatelliteGlyph className="hero-satellite-2 hero-sat-2-motion" />
        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="hero-mini-asteroid-1 hero-mini-1-motion" loading="eager" decoding="async" />
        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="hero-mini-asteroid-2 hero-mini-2-motion" loading="eager" decoding="async" />

        {/* Foreground Astronaut & primary Asteroid */}
        <div className="sc-hero-astronaut-wrap" aria-hidden="true">
          <img src={astronautImg} alt="" width={864} height={1152} className="sc-hero-astronaut hero-astronaut-motion" loading="eager" fetchpriority="high" decoding="async" />
        </div>
        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="sc-hero-asteroid hero-asteroid-motion" loading="eager" decoding="async" />

        {/* HUD coordinates */}
        <div className="sc-hud-tag hero-hud-coords" aria-hidden="true">
          <div>SECTOR 01 // 28.5729° N</div>
          <div>TELEMETRY · 4-AGENT PIPELINE</div>
        </div>

        <div className="container sc-hero-grid">
          <div className="sc-hero-type">
            <div className="hero-line-reveal sc-eyebrow sc-eyebrow--lime">
              UNCOVER · MULTI-AGENT INTELLIGENCE
            </div>
            <h1 className="sc-hero-headline">
              <span className="hero-line-reveal hero-split-1" style={{ display: 'block' }}>
                ENTER
              </span>
              <span className="hero-line-reveal hero-split-2 outline-silver" style={{ display: 'block' }}>
                THE
              </span>
              <span className="hero-line-reveal hero-split-3 lime-word" style={{ display: 'block' }}>
                UNKNOWN.
              </span>
            </h1>
          </div>

          <div className="sc-hero-footer hero-line-reveal">
            <p className="sc-hero-caption">
              Four autonomous research and verification agents built to interrogate live web evidence, expose contradictions, and uncover what is true.
            </p>

            <div className="sc-hero-cta-group">
              <Link to="/workspace" className="sc-btn-lime">
                Start Researching
                <ArrowRight size={18} />
              </Link>
              <a href="#question-what-you-see" className="sc-link-minimal">
                Scroll the Journey
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SCENE 2: QUESTION WHAT YOU SEE (ATMOSPHERIC GREY/WHITE CLOUDS) */}
      <section
        id="question-what-you-see"
        className="sc-clouds"
        aria-labelledby="clouds-heading"
      >
        <img src={cloudImg} alt="" aria-hidden="true" width={1344} height={756} className="sc-clouds-bg clouds-bg-motion" loading="lazy" decoding="async" />
        <div className="sc-clouds-mist-layer clouds-mist-motion" aria-hidden="true" />
        <div className="clouds-light-beams clouds-beams-motion" aria-hidden="true" />
        <div className="clouds-shadow-sweep clouds-shadow-motion" aria-hidden="true" />
        <svg className="clouds-particles clouds-particles-motion" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="160" cy="180" r="2.2" fill="#0B0D12" opacity="0.24" />
          <circle cx="490" cy="340" r="1.8" fill="#0B0D12" opacity="0.2" />
          <circle cx="820" cy="190" r="2.4" fill="#FFFFFF" opacity="0.65" />
          <circle cx="1010" cy="480" r="2" fill="#0B0D12" opacity="0.22" />
        </svg>
        <div className="sc-clouds-mist-top" aria-hidden="true" />
        <div className="sc-clouds-scrim" aria-hidden="true" />
        <div className="sc-clouds-mist-bottom" aria-hidden="true" />
        <div className="sc-clouds-dark-fade clouds-dark-fade-el" aria-hidden="true" />

        <div className="sc-hud-tag sc-hud-tag--dark clouds-hud-note" aria-hidden="true">
          FIG. 01 — EPISTEMIC FOG // ALT 18,400M
        </div>

        <div className="container sc-clouds-inner">
          <div className="clouds-title-clip">
            <div className="sc-eyebrow sc-eyebrow--dark">01 / QUESTION WHAT YOU SEE</div>
            <h2 id="clouds-heading" className="sc-clouds-title">
              FLUENT ANSWERS
              <br />
              HIDE THE FOG.
            </h2>
          </div>

          <div className="sc-clouds-list">
            {PROBLEM_POINTS.map((item) => (
              <div key={item.num} className="sc-clouds-item">
                <span className="sc-clouds-num">{item.num}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SCENE 3: FOUR INTELLIGENCE SYSTEMS */}
      <section id="intelligence-systems" className="sc-agents" aria-labelledby="agents-heading">
        <svg className="agents-orbital-system agents-orbital-motion" viewBox="0 0 420 420" fill="none" aria-hidden="true">
          <circle cx="210" cy="210" r="188" stroke="rgba(215,255,60,0.28)" strokeWidth="1" strokeDasharray="8 6" />
          <circle cx="210" cy="210" r="142" stroke="rgba(108,155,255,0.26)" strokeWidth="1" />
          <circle cx="210" cy="22" r="5" fill="#D7FF3C" />
          <circle cx="68" cy="210" r="4" fill="#6C9BFF" />
        </svg>
        <div className="chrome-sphere sc-agents-chrome agents-chrome-motion" aria-hidden="true" />

        <div className="container">
          <div className="sc-agents-header">
            <div className="sc-eyebrow sc-eyebrow--lime">02 / FOUR INTELLIGENCE SYSTEMS</div>
            <h2 id="agents-heading" className="sc-agents-title">
              SEPARATE THE SEARCH FROM THE VERDICT.
            </h2>
          </div>

          {/* Sequential Node Telemetry Rail */}
          <div className="agents-node-rail" aria-hidden="true">
            <div className="agents-node-line">
              <div
                className="agents-node-line-fill"
                style={{ transform: `scaleX(${activeAgentIdx / 3})` }}
              />
            </div>
            {AGENT_DEFS.map((agent, idx) => {
              const isActive = idx === activeAgentIdx;
              const isCompleted = idx < activeAgentIdx;
              return (
                <div
                  key={agent.id}
                  className={`agents-node-chip ${isActive ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}`}
                >
                  <span className="agents-node-dot" />
                  <span>UNIT {agent.number}</span>
                </div>
              );
            })}
          </div>

          <div className="sc-agents-grid">
            <div className="sc-agent-tabs" role="tablist" aria-label="UNCOVER AI Agents">
              {AGENT_DEFS.map((agent, idx) => {
                const selected = idx === activeAgentIdx;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => selectAgent(idx)}
                    className="sc-agent-tab"
                  >
                    <div>
                      <div
                        className="mono"
                        style={{
                          fontSize: '0.72rem',
                          color: selected ? '#d7ff3c' : '#8492b0',
                          marginBottom: 4
                        }}
                      >
                        UNIT {agent.number}
                      </div>
                      <div
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.28rem',
                          fontWeight: 700,
                          color: selected ? '#f4f6fb' : '#9aa5bc'
                        }}
                      >
                        {agent.title}
                      </div>
                    </div>
                    <ArrowRight size={17} color={selected ? '#d7ff3c' : '#8492b0'} />
                  </button>
                );
              })}
            </div>

            {activeAgent && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeAgent.id}
                  role="tabpanel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="sc-agent-stage"
                >
                  <div>
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.74rem',
                        color: '#d7ff3c',
                        letterSpacing: '0.14em',
                        marginBottom: 12
                      }}
                    >
                      ACTIVE MODULE · UNIT {activeAgent.number}
                    </div>
                    <h3 style={{ fontSize: '1.85rem', marginBottom: 12 }}>{activeAgent.title}</h3>
                    <p style={{ fontSize: '1rem', color: '#c5cee0', lineHeight: 1.65 }}>
                      {activeAgent.role}
                    </p>
                  </div>

                  {activeContract && (
                    <div className="sc-agent-contracts">
                      <div>
                        <div className="mono" style={{ fontSize: '0.68rem', color: '#8492b0', marginBottom: 4 }}>
                          INPUT
                        </div>
                        <div style={{ fontSize: '0.88rem' }}>{activeContract.input}</div>
                      </div>
                      <div>
                        <div className="mono" style={{ fontSize: '0.68rem', color: '#8492b0', marginBottom: 4 }}>
                          OUTPUT
                        </div>
                        <div style={{ fontSize: '0.88rem' }}>{activeContract.output}</div>
                      </div>
                      <div style={{ gridColumn: '1 / -1', marginTop: 4 }}>
                        <div className="mono" style={{ fontSize: '0.68rem', color: '#d7ff3c', marginBottom: 4 }}>
                          INTEGRITY GUARANTEE
                        </div>
                        <div style={{ fontSize: '0.88rem', color: '#c5cee0' }}>
                          {activeContract.guarantee}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </section>

      {/* SCENE 4: FOLLOW THE EVIDENCE (SPACECRAFT + ASTEROIDS + PROBE + RADAR) */}
      <section id="follow-the-evidence" className="sc-passage" aria-labelledby="passage-heading">
        <svg className="sc-passage-radar passage-radar-motion" viewBox="0 0 400 400" fill="none" aria-hidden="true">
          <circle cx="200" cy="200" r="190" stroke="rgba(108,155,255,0.22)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="200" cy="200" r="125" stroke="rgba(215,255,60,0.2)" strokeWidth="1" />
          <line x1="200" y1="10" x2="200" y2="390" stroke="rgba(197,206,224,0.12)" strokeWidth="1" />
          <line x1="10" y1="200" x2="390" y2="200" stroke="rgba(197,206,224,0.12)" strokeWidth="1" />
        </svg>

        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="sc-passage-asteroid-r passage-asteroid-motion" loading="lazy" decoding="async" />
        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="sc-passage-asteroid-l passage-asteroid-l-motion" loading="lazy" decoding="async" />
        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="sc-passage-debris passage-debris-motion" loading="lazy" decoding="async" />
        <SatelliteGlyph className="sc-passage-probe passage-probe-motion" />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ maxWidth: 740 }}>
              <div className="sc-eyebrow sc-eyebrow--lime">03 / FOLLOW THE EVIDENCE</div>
              <h2 id="passage-heading" className="sc-agents-title">
                FOUR STAGES FROM QUERY TO VERIFIED RECORD.
              </h2>
            </div>
            <div className="sc-hud-tag" aria-hidden="true">
              TRAJECTORY // SEQ 01–04
            </div>
          </div>

          <div className="sc-spacecraft-wrap" aria-hidden="true">
            <div className="sc-spacecraft-trail" />
            <img src={spacecraftImg} alt="" width={1344} height={756} className="sc-spacecraft-img spacecraft-flight" loading="lazy" decoding="async" />
          </div>

          <div className="sc-passage-steps">
            <div className="sc-passage-spine passage-spine-fill" aria-hidden="true" />
            <div className="sc-passage-pulse passage-pulse-dot" aria-hidden="true" />
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="passage-step-item">
                <div className="sc-passage-step-num">{step.num}</div>
                <h3 style={{ fontSize: '1.18rem', marginBottom: 8 }}>{step.title}</h3>
                <p style={{ fontSize: '0.92rem', color: '#9aa5bc' }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SCENE 5: REVEAL THE TRUTH (LIGHT MONOCHROME DOSSIER) */}
      <section id="reveal-the-truth" className="sc-dossier-band" aria-labelledby="dossier-heading">
        <div className="dossier-frag dossier-frag--1 dossier-frag-1-motion" aria-hidden="true">
          REF // TAVILY-PROVENANCE-VERIFIED
        </div>
        <div className="dossier-frag dossier-frag--2 dossier-frag-2-motion" aria-hidden="true">
          AUDIT // ZERO-FABRICATION-POLICY
        </div>

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ maxWidth: 760 }}>
            <div className="sc-eyebrow sc-eyebrow--dark">04 / REVEAL THE TRUTH</div>
            <h2 id="dossier-heading" className="sc-clouds-title" style={{ fontSize: 'clamp(2.3rem, 5vw, 4.2rem)' }}>
              INSPECT EVERY CLAIM, CONFLICT &amp; SOURCE.
            </h2>
          </div>

          <div className="sc-dossier-panel dossier-panel-scroll">
            <div className="dossier-scan-bar dossier-scan-motion" aria-hidden="true" />
            <div className="sc-dossier-head">
              <div>
                <div className="mono" style={{ fontSize: '0.72rem', color: '#4a556e' }}>
                  BENCHMARK DOSSIER · {demoSample?.category?.toUpperCase()}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', marginTop: 2 }}>
                  {demoSample?.title}
                </div>
              </div>

              <div className="sc-dossier-tabs" role="tablist" aria-label="Dossier preview tabs">
                {[
                  { id: 'claims', label: 'Claims' },
                  { id: 'conflicts', label: 'Conflicts' },
                  { id: 'sources', label: 'Sources' },
                  { id: 'findings', label: 'Findings' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={dossierTab === tab.id}
                    onClick={() => setDossierTab(tab.id)}
                    className="sc-dossier-tab"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sc-dossier-body">
              {dossierTab === 'claims' && demoSample?.factCheckerAgent?.claims && (
                <div>
                  {demoSample.factCheckerAgent.claims.slice(0, 3).map((claim, idx) => (
                    <div key={claim.id} className="sc-claim-row">
                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <span className="sc-claim-index">0{idx + 1}</span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.98rem', marginBottom: 4 }}>
                            {claim.statement}
                          </div>
                          <div style={{ fontSize: '0.88rem', color: '#4a556e' }}>
                            {claim.rationale}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`sc-verdict-tag ${
                          claim.status === 'VERIFIED'
                            ? 'sc-verdict-tag--verified'
                            : claim.status === 'DISPUTED'
                            ? 'sc-verdict-tag--disputed'
                            : 'sc-verdict-tag--partial'
                        }`}
                      >
                        {claim.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {dossierTab === 'conflicts' && demoSample?.conflictAnalystAgent?.conflicts && (
                <div style={{ display: 'grid', gap: 16 }}>
                  {demoSample.conflictAnalystAgent.conflicts.slice(0, 2).map((conf) => (
                    <div
                      key={conf.id}
                      style={{
                        padding: 18,
                        background: '#f7f8fa',
                        border: '1px solid #dfe3ec'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                        <strong>{conf.topic}</strong>
                        <span className="sc-verdict-tag sc-verdict-tag--disputed">{conf.severity}</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '0.88rem', color: '#3b4252' }}>
                        <div>
                          <strong className="mono" style={{ fontSize: '0.72rem' }}>
                            {conf.sourceA?.name}:{' '}
                          </strong>
                          {conf.sourceA?.position}
                        </div>
                        <div>
                          <strong className="mono" style={{ fontSize: '0.72rem' }}>
                            {conf.sourceB?.name}:{' '}
                          </strong>
                          {conf.sourceB?.position}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {dossierTab === 'sources' && demoSample?.researchAgent?.sources && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
                  {demoSample.researchAgent.sources.slice(0, 4).map((src) => (
                    <div
                      key={src.id}
                      style={{
                        padding: 16,
                        background: '#f7f8fa',
                        border: '1px solid #dfe3ec'
                      }}
                    >
                      <div className="mono" style={{ fontSize: '0.72rem', color: '#3b4252', marginBottom: 4 }}>
                        {src.domain}
                      </div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 700, marginBottom: 6 }}>
                        {src.title}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: '#4a556e' }}>
                        {src.snippet?.slice(0, 110)}...
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {dossierTab === 'findings' && demoSample?.reportGeneratorAgent?.keyFindings && (
                <ul style={{ display: 'grid', gap: 10, paddingLeft: 20, color: '#2b313d' }}>
                  {demoSample.reportGeneratorAgent.keyFindings.map((finding, idx) => (
                    <li key={idx} style={{ fontSize: '0.96rem' }}>
                      {finding}
                    </li>
                  ))}
                </ul>
              )}

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 18,
                  borderTop: '1px solid #e2e6ef',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <span className="mono" style={{ fontSize: '0.74rem', color: '#4a556e', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#0f7a49" />
                  Pre-compiled demo benchmark · Live mode runs Tavily + Gemini
                </span>
                <Link
                  to={`/workspace?query=${encodeURIComponent(demoSample?.query || '')}`}
                  className="sc-btn-lime"
                  style={{ padding: '10px 20px', fontSize: '0.86rem' }}
                >
                  Open in Workspace
                  <ExternalLink size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SCENE 6: BEGIN YOUR INVESTIGATION */}
      <section className="sc-final" aria-labelledby="final-cta-heading">
        <svg className="final-orbital-rig final-orbital-motion" viewBox="0 0 500 500" fill="none" aria-hidden="true">
          <circle cx="250" cy="250" r="230" stroke="rgba(197,206,224,0.22)" strokeWidth="1" strokeDasharray="6 8" />
          <circle cx="250" cy="250" r="165" stroke="rgba(215,255,60,0.22)" strokeWidth="1" />
          <circle cx="250" cy="20" r="4" fill="#D7FF3C" />
        </svg>
        <img src={asteroidImg} alt="" aria-hidden="true" width={1024} height={1024} className="final-asteroid final-asteroid-motion" loading="lazy" decoding="async" />
        <div className="chrome-sphere sc-final-chrome final-chrome-motion" aria-hidden="true" />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="final-title-scroll">
            <div className="sc-eyebrow sc-eyebrow--lime" style={{ justifyContent: 'center' }}>
              05 / BEGIN YOUR INVESTIGATION
            </div>
            <h2 id="final-cta-heading" className="sc-final-title">
              GO BEYOND INFORMATION.
              <br />
              UNCOVER THE TRUTH.
            </h2>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24, flexWrap: 'wrap', marginTop: 36 }}>
              <div className="final-cta-wrap">
                <span className="final-cta-ring" aria-hidden="true" />
                <Link
                  to={isAuthenticated ? '/workspace' : '/register'}
                  className="sc-btn-lime"
                >
                  {isAuthenticated ? 'Launch Workspace' : 'Start Researching'}
                  <ArrowRight size={18} />
                </Link>
              </div>
              <Link
                to={isAuthenticated ? '/history' : '/login'}
                className="sc-link-minimal"
              >
                {isAuthenticated ? 'Saved History' : 'Sign In'}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
