import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Card, Input, PageHeader } from '../components/ui/primitives';

const ARTICLES = [
  {
    title: 'Getting Started with DocLens',
    topic: 'Overview',
    body: 'Use OCR Studio to upload PDF, PNG, JPEG, or TIFF files and inspect recognition. Register documents and transcriptions in a dataset to compare OCR methods.',
  },
  {
    title: 'Confidence vs Measured Accuracy',
    topic: 'Evaluation',
    body: 'RapidOCR confidence is a routing signal. Transcription accuracy is measured against ground truth. Vision output does not include a confidence score.',
  },
  {
    title: 'Understanding CER and WER',
    topic: 'Evaluation',
    body: 'Character Error Rate (CER) and Word Error Rate (WER) use edit distance divided by reference length. Zero means the normalized references and predictions match.',
  },
  {
    title: 'How Intelligent LLM Fallback Works',
    topic: 'Pipeline',
    body: 'Hybrid OCR runs RapidOCR first. When the page triggers the fallback policy and cloud processing is authorized, it can send the page to OpenAI for a second transcription.',
  },
  {
    title: 'Keyboard Shortcuts',
    topic: 'Productivity',
    body: 'Press Cmd/Ctrl + K anywhere to open the command palette. Inside Review Queue: A approves, R rejects, S or J moves to the next item, and K moves to the previous item.',
  },
  {
    title: 'Backend Connection',
    topic: 'Architecture',
    body: 'The workspace connects to FastAPI at the configured API URL. Open the backend Control Center for service checks and API documentation.',
  },
];

export function HelpPage() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return ARTICLES;
    const q = query.toLowerCase();
    return ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.topic.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div>
      <PageHeader
        title="Help & Documentation"
        description="Technical reference on OCR evaluation, CER/WER metrics, fallback gating, and keyboard shortcuts."
      />

      <div className="relative mb-5 max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-(--fg-muted)" />
        <Input
          placeholder="Search documentation…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-8"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((a) => (
          <Card key={a.title} className="p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand">
              {a.topic}
            </p>
            <h2 className="mt-1 text-sm font-semibold">{a.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-(--fg-muted)">{a.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
