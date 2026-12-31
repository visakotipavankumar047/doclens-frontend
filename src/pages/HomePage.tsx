import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Eye,
  FileCheck2,
  FileText,
  FlaskConical,
  Layers,
  Moon,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
  TriangleAlert,
} from 'lucide-react';
import { DocLensLogo } from '../components/ui/DocLensLogo';
import { Badge, Button, SimulatedBadge } from '../components/ui/primitives';
import { useAppStore } from '../stores/useAppStore';

gsap.registerPlugin(ScrollTrigger);

const HERO_REGIONS = [
  {
    id: 'h1',
    label: 'Supplier',
    raw: 'NORTHGATE READY-MIX CONCRETE LTD.',
    recovered: 'NORTHGATE READY-MIX CONCRETE LTD.',
    conf: 0.98,
    fallback: false,
    bbox: { top: '12%', left: '8%', width: '74%', height: '10%' },
  },
  {
    id: 'h2',
    label: 'Invoice No',
    raw: 'INV-2026-0842',
    recovered: 'INV-2026-0842',
    conf: 0.96,
    fallback: false,
    bbox: { top: '28%', left: '8%', width: '44%', height: '9%' },
  },
  {
    id: 'h3',
    label: 'Total Due',
    raw: '$8,111.O4',
    recovered: '$8,111.04',
    conf: 0.61,
    fallback: true,
    bbox: { top: '48%', left: '8%', width: '48%', height: '11%' },
  },
  {
    id: 'h4',
    label: 'VAT ID',
    raw: 'DE-8l294O5l2',
    recovered: 'DE-812940512',
    conf: 0.54,
    fallback: true,
    bbox: { top: '65%', left: '8%', width: '52%', height: '10%' },
  },
  {
    id: 'h5',
    label: 'Coverage',
    raw: '$?,000,000 Liability',
    recovered: '$5,000,000 Liability',
    conf: 0.48,
    fallback: true,
    bbox: { top: '80%', left: '8%', width: '62%', height: '10%' },
  },
];

const PIPELINE_STAGES = [
  {
    id: 0,
    title: '01 · Preprocess & Baseline OCR',
    subtitle: 'Fast, low-cost first pass on every page',
    detail:
      'Deskew, denoise, and contrast normalization prepare degraded scans before RapidOCR extracts text regions and character-level confidence scores in under 500 ms.',
    metric: '~480 ms · ~$0.0004/doc',
  },
  {
    id: 1,
    title: '02 · Confidence & Validity Gate',
    subtitle: 'Catch errors before they enter downstream systems',
    detail:
      'Each extracted region and field is evaluated against a configurable threshold (e.g., τ = 0.75) plus format checks for VAT IDs, totals, dates, and policy numbers.',
    metric: 'Triggers fallback on ~36% of noisy docs',
  },
  {
    id: 2,
    title: '03 · Selective Vision LLM Fallback',
    subtitle: 'Recover only what baseline OCR could not read',
    detail:
      'Only low-confidence crops and failing fields are routed to the vision-language model, combining VLM accuracy on degraded text with traditional OCR speed and cost.',
    metric: '~93.9% simulated char accuracy',
  },
];

const CATEGORIES = [
  'Invoices',
  'Construction contracts',
  'Insurance certificates',
  'Tax certificates',
  'Safety compliance documents',
  'Delivery notes',
  'Work orders',
  'Subcontractor registration forms',
  'Technical specifications',
  'Unknown / handwritten notes',
];

export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { toggleTheme } = useAppStore();
  const [activeStage, setActiveStage] = useState(0);
  const [llmEnabled, setLlmEnabled] = useState(true);
  const [revealedCount, setRevealedCount] = useState(HERO_REGIONS.length);

  // Progressive recognition reveal loop in hero
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    let i = 1;
    const id = setInterval(() => {
      i = i >= HERO_REGIONS.length ? 1 : i + 1;
      setRevealedCount(i);
    }, 1150);
    return () => clearInterval(id);
  }, []);

  // GSAP entrance & scroll-triggered reveals
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-(--bg) text-(--fg)">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-(--border) bg-(--bg)/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <DocLensLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-(--fg-muted) md:flex" aria-label="Primary">
            <a href="#problem" className="hover:text-(--fg)">Product</a>
            <a href="#pipeline" className="hover:text-(--fg)">How it works</a>
            <a href="#architecture" className="hover:text-(--fg)">Technology</a>
            <a href="#benchmarks" className="hover:text-(--fg)">Benchmarks</a>
          </nav>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              <Sun className="h-4 w-4 dark:hidden" />
              <Moon className="hidden h-4 w-4 dark:block" />
            </Button>
            <Link to="/app">
              <Button size="sm">
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-(--border) bg-editorial-grid">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <div className="lg:col-span-6">
            <div className="hero-stagger mb-5 flex flex-wrap items-center gap-2">
              <SimulatedBadge label="Independent Portfolio Demo · Simulated Metrics" />
            </div>
            <h1 className="hero-stagger font-display text-4xl font-bold leading-[1.06] tracking-tight text-(--fg) sm:text-5xl lg:text-6xl">
              See beyond the noise.
            </h1>
            <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-(--fg-muted) sm:text-lg">
              An intelligent document recognition platform that combines traditional OCR and
              vision-language models to recover information from challenging construction documents.
            </p>
            <div className="hero-stagger mt-8 flex flex-wrap items-center gap-3">
              <Link to="/app/studio">
                <Button size="lg">
                  Launch OCR Studio
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/app/benchmarks">
                <Button variant="outline" size="lg">
                  Explore Benchmarks
                </Button>
              </Link>
            </div>
            <p className="hero-stagger mt-5 font-mono text-[11px] text-(--fg-muted)">
              Inspired by CoCrafter&apos;s OCR LLM Benchmarking challenge · Frontend demo using synthetic fixtures
            </p>
          </div>

          {/* Interactive Degraded Document Scanner */}
          <div className="hero-stagger lg:col-span-6">
            <div className="rounded-xl border border-(--border-strong) bg-(--bg-surface) p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-(--border) pb-3">
                <div className="flex items-center gap-2">
                  <ScanLine className="h-4 w-4 text-brand" />
                  <span className="font-mono text-xs font-medium">
                    INV-2026-0842_site_scan.jpg
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLlmEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    llmEnabled
                      ? 'border-brand/40 bg-amber-500/10 text-brand dark:text-amber-400'
                      : 'border-(--border) bg-(--bg-secondary) text-(--fg-muted)'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  LLM Fallback: {llmEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                {/* Document surface with scan beam & bounding boxes */}
                <div className="relative sm:col-span-6 aspect-[1/1.25] overflow-hidden rounded-lg border border-[#D4D1C8] bg-[#F5F2EB] p-3 text-charcoal">
                  {/* Shadow & fold artifacts */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(130deg, transparent 42%, rgba(33,33,31,0.12) 78%, rgba(33,33,31,0.22) 100%)',
                    }}
                  />
                  {/* Scanning beam */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-full">
                    <div className="animate-scan-beam h-0.5 w-full bg-brand shadow-[0_0_16px_4px_rgba(180,83,9,0.45)]" />
                  </div>

                  <p className="font-mono text-[9px] uppercase tracking-wider text-muted">
                    Degraded field scan · −2.4° skew
                  </p>

                  {HERO_REGIONS.map((reg, idx) => {
                    const active = idx < revealedCount;
                    const isFallback = reg.fallback;
                    return (
                      <div
                        key={reg.id}
                        style={reg.bbox}
                        className={`absolute flex items-center rounded-xs border px-1.5 font-mono text-[9px] transition-all duration-300 ${
                          !active
                            ? 'border-transparent opacity-45'
                            : isFallback
                              ? llmEnabled
                                ? 'border-brand bg-amber-500/20 opacity-100'
                                : 'border-error bg-red-500/20 opacity-100'
                              : 'border-success bg-emerald-500/15 opacity-100'
                        }`}
                      >
                        <span className="truncate font-semibold">
                          {active && llmEnabled ? reg.recovered : reg.raw}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Live extraction readout */}
                <div className="sm:col-span-6 flex flex-col justify-between space-y-2">
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-(--fg-muted)">
                      Progressive Extraction (Simulated)
                    </p>
                    {HERO_REGIONS.map((reg, idx) => {
                      const visible = idx < revealedCount;
                      const recovered = llmEnabled && reg.fallback;
                      return (
                        <div
                          key={reg.id}
                          className={`rounded-md border px-2.5 py-2 text-xs transition-opacity duration-300 ${
                            visible ? 'opacity-100' : 'opacity-30'
                          } ${
                            reg.fallback && !llmEnabled
                              ? 'border-red-500/30 bg-red-500/5'
                              : recovered
                                ? 'border-brand/35 bg-amber-500/8'
                                : 'border-(--border) bg-(--bg-secondary)/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-medium text-(--fg-muted)">
                              {reg.label}
                            </span>
                            <span className="font-mono text-[10px] tabular-nums">
                              {recovered ? (
                                <span className="text-brand dark:text-amber-400">LLM Recovered</span>
                              ) : (
                                `${Math.round(reg.conf * 100)}% conf`
                              )}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[11px] font-medium">
                            {recovered ? reg.recovered : reg.raw}
                          </p>
                          {recovered && (
                            <p className="mt-0.5 truncate font-mono text-[10px] text-error line-through">
                              OCR: {reg.raw}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between border-t border-(--border) pt-2 font-mono text-[10px] text-(--fg-muted)">
                    <span>Simulated pipeline</span>
                    <span>{llmEnabled ? '3 regions recovered' : '3 low-conf errors'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. The Document Recognition Problem */}
      <section id="problem" className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
            01 · The Problem
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Construction documents break naive OCR pipelines.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-(--fg-muted) sm:text-base">
            Site photos taken under harsh shadows, crumpled delivery notes, faxed tax certificates,
            and rubber-stamped invoices routinely confuse character-level OCR — silently corrupting
            invoice totals, VAT IDs, and insurance coverage limits.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Poor Lighting & Glare', desc: 'Uneven warehouse lighting and diagonal shadows drop local contrast below binarization thresholds.' },
            { title: 'Crumpled & Skewed Scans', desc: 'Pocket-folded delivery notes introduce perspective warp and crease lines across digits.' },
            { title: 'Compression & Low DPI', desc: '120 DPI fax TIFFs and re-compressed JPEGs turn 0/O, 1/l, and 5/S into ambiguous blobs.' },
            { title: 'Partial Obstruction', desc: 'Smudges, staples, stamps, and handwritten notes break rigid layout assumptions.' },
          ].map((item) => (
            <div key={item.title} className="rounded-lg border border-(--border) bg-(--bg-surface) p-5">
              <TriangleAlert className="h-4 w-4 text-brand" />
              <h3 className="mt-3 text-sm font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-(--fg-muted)">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Conventional OCR vs Intelligent Fallback */}
      <section className="reveal-section border-y border-(--border) bg-(--bg-surface)">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
              02 · Why Hybrid
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
              Conventional OCR alone is fragile. Pure LLM vision is expensive.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                name: 'Traditional OCR Only',
                badge: 'Baseline',
                variant: 'neutral' as const,
                points: ['Sub-second CPU inference', 'Minimal per-document cost', 'Degrades sharply on shadows, blur, and creases', 'No semantic validation of extracted fields'],
              },
              {
                name: 'Vision LLM Only',
                badge: 'High Cost',
                variant: 'info' as const,
                points: ['Strong contextual recovery on noisy scans', 'Handles skew, stamps, and handwriting', 'Higher latency (2.5–3.5s simulated)', 'Unnecessary token spend on clean PDFs'],
              },
              {
                name: 'Hybrid OCR + Fallback',
                badge: 'Recommended',
                variant: 'brand' as const,
                points: ['Fast OCR handles clean regions first', 'Confidence + regex gate isolates risk', 'LLM invoked only on uncertain regions', 'Balances accuracy, latency, and unit cost'],
              },
            ].map((col) => (
              <div
                key={col.name}
                className={`rounded-lg border p-6 ${
                  col.variant === 'brand'
                    ? 'border-brand/50 bg-amber-500/[0.03]'
                    : 'border-(--border) bg-(--bg)'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">{col.name}</h3>
                  <Badge variant={col.variant}>{col.badge}</Badge>
                </div>
                <ul className="mt-4 space-y-2.5 text-xs text-(--fg-muted)">
                  {col.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive Three-Stage Processing Pipeline */}
      <section id="pipeline" className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
            03 · Three-Stage Pipeline
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Selective escalation, inspectable at every step.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {PIPELINE_STAGES.map((stage) => (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStage(stage.id)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  activeStage === stage.id
                    ? 'border-brand bg-(--bg-surface) shadow-xs'
                    : 'border-(--border) bg-(--bg-secondary)/40 hover:bg-(--bg-surface)'
                }`}
              >
                <p className="font-mono text-xs font-semibold text-brand">{stage.title}</p>
                <p className="mt-1 text-sm font-medium text-(--fg)">{stage.subtitle}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-xl border border-(--border) bg-(--bg-surface) p-6 sm:p-8">
              <div>
                <Badge variant="brand">Stage {activeStage + 1} of 3</Badge>
                <h3 className="mt-3 font-display text-2xl font-bold">
                  {PIPELINE_STAGES[activeStage].title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-(--fg-muted)">
                  {PIPELINE_STAGES[activeStage].detail}
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-(--border) pt-4">
                <span className="font-mono text-xs text-(--fg)">
                  {PIPELINE_STAGES[activeStage].metric}
                </span>
                <SimulatedBadge label="Simulated Estimate" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 & 5. Simulated Benchmarking Snapshot */}
      <section id="benchmarks" className="reveal-section border-y border-(--border) bg-(--bg-surface)">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
                04 · Benchmarking Methodology
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Measured against ground truth — never model confidence.
              </h2>
              <p className="mt-2 text-sm text-(--fg-muted)">
                DocLens separates self-reported confidence scores from true Character Error Rate (CER)
                and Word Error Rate (WER) evaluated on annotated ground-truth text.
              </p>
            </div>
            <SimulatedBadge label="All Figures Simulated" />
          </div>

          <div className="mt-8 overflow-x-auto rounded-lg border border-(--border)">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-(--border) bg-(--bg-secondary) font-mono text-[11px] uppercase tracking-wider text-(--fg-muted)">
                <tr>
                  <th className="px-4 py-3">Pipeline</th>
                  <th className="px-4 py-3">Char Accuracy (Sim)</th>
                  <th className="px-4 py-3">Avg Latency (Sim)</th>
                  <th className="px-4 py-3">Est. Cost / Doc (Sim)</th>
                  <th className="px-4 py-3">Fallback Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border) font-mono tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-sans font-medium">Traditional OCR (RapidOCR)</td>
                  <td className="px-4 py-3">74.8%</td>
                  <td className="px-4 py-3">480 ms</td>
                  <td className="px-4 py-3">$0.0004</td>
                  <td className="px-4 py-3">0%</td>
                </tr>
                <tr className="bg-amber-500/[0.04]">
                  <td className="px-4 py-3 font-sans font-semibold text-brand dark:text-amber-400">
                    Hybrid OCR + LLM Fallback
                  </td>
                  <td className="px-4 py-3 font-semibold">93.9%</td>
                  <td className="px-4 py-3">1,290 ms</td>
                  <td className="px-4 py-3">$0.0038</td>
                  <td className="px-4 py-3">36.4%</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-sans font-medium">Vision LLM Only</td>
                  <td className="px-4 py-3">94.6%</td>
                  <td className="px-4 py-3">2,840 ms</td>
                  <td className="px-4 py-3">$0.0112</td>
                  <td className="px-4 py-3">100%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-(--fg-muted)">
            <span>Demo values computed from synthetic fixture set — not real provider benchmarks or live pricing.</span>
            <Link to="/app/benchmarks" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
              Open full benchmark lab <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Interactive App Preview */}
      <section className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
              05 · Application Workspace
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
              Built like an instrument, not a generic dashboard.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-(--fg-muted)">
              Explore the three-panel OCR Studio, human-in-the-loop Review Queue with keyboard
              shortcuts, ground-truth Dataset Manager, and multi-metric Benchmark Laboratory.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to="/app/studio"><Button size="sm">OCR Studio</Button></Link>
              <Link to="/app/review"><Button variant="outline" size="sm">Review Queue</Button></Link>
              <Link to="/app/quality"><Button variant="outline" size="sm">Quality Analysis</Button></Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-(--border) bg-(--bg-surface) p-4 sm:grid-cols-3">
              {[
                { label: 'OCR Studio', icon: ScanLine, desc: '3-panel viewer + bbox sync', to: '/app/studio' },
                { label: 'Benchmarks', icon: FlaskConical, desc: 'CER/WER vs cost & latency', to: '/app/benchmarks' },
                { label: 'Documents', icon: FileText, desc: 'Filterable table & drawer', to: '/app/documents' },
                { label: 'Review Queue', icon: ShieldCheck, desc: 'Keyboard HITL corrections', to: '/app/review' },
                { label: 'Classification', icon: Layers, desc: 'Confusion matrix & overrides', to: '/app/classification' },
                { label: 'Model Matrix', icon: Cpu, desc: 'Thresholds & fallback rules', to: '/app/models' },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.to}
                    to={card.to}
                    className="group rounded-lg border border-(--border) bg-(--bg) p-4 transition-colors hover:border-brand/50"
                  >
                    <Icon className="h-4 w-4 text-brand" />
                    <p className="mt-2.5 text-sm font-semibold group-hover:text-brand">
                      {card.label}
                    </p>
                    <p className="mt-1 text-[11px] text-(--fg-muted)">{card.desc}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Supported Document Categories */}
      <section className="reveal-section border-y border-(--border) bg-(--bg-surface)">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
            06 · Document Coverage
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Supported construction document categories
          </h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 rounded-md border border-(--border) bg-(--bg) px-3 py-1.5 text-xs font-medium text-(--fg)"
              >
                <FileCheck2 className="h-3.5 w-3.5 text-brand" />
                {cat}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Technology Architecture */}
      <section id="architecture" className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
          07 · Architecture
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
          Frontend built now. Backend contracts ready for FastAPI.
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-(--border) bg-(--bg-surface) p-5">
            <Eye className="h-4 w-4 text-brand" />
            <h3 className="mt-3 text-sm font-semibold">Client &amp; Visualization</h3>
            <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-(--fg-muted)">
              React 19 · TypeScript · Vite · Tailwind CSS · TanStack Query &amp; Table · Zustand · Recharts · PDF.js · GSAP
            </p>
          </div>
          <div className="rounded-lg border border-(--border) bg-(--bg-surface) p-5">
            <Layers className="h-4 w-4 text-brand" />
            <h3 className="mt-3 text-sm font-semibold">Service &amp; Mock Boundary</h3>
            <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-(--fg-muted)">
              Typed service layer + Axios client targeting VITE_API_BASE_URL (/api/v1/*). No secrets in frontend env.
            </p>
          </div>
          <div className="rounded-lg border border-(--border) bg-(--bg-surface) p-5">
            <Cpu className="h-4 w-4 text-brand" />
            <h3 className="mt-3 text-sm font-semibold">Future OCR Backend</h3>
            <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-(--fg-muted)">
              Designed to plug into FastAPI, PostgreSQL, RapidOCR, and server-side VLM API keys without UI refactors.
            </p>
          </div>
        </div>
      </section>

      {/* 9. Final CTA & Footer */}
      <section className="border-t border-(--border) bg-charcoal text-warm-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to inspect the OCR pipeline?
              </h2>
              <p className="mt-2 text-sm text-[#A8A6A0]">
                Launch the interactive workspace in your browser — no backend setup required.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/studio">
                <Button size="lg">Launch OCR Studio</Button>
              </Link>
              <Link to="/app/benchmarks">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/25 bg-transparent text-warm-white hover:bg-white/10"
                >
                  Explore Benchmarks
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#A8A6A0] sm:flex-row sm:items-center">
            <p>
              DocLens — Independent portfolio project inspired by CoCrafter&apos;s OCR LLM Benchmarking challenge.
            </p>
            <p className="font-mono text-[11px]">
              Simulated demo data only · No testimonials or production claims
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
