'use client';

// The Office's room for a church's own tools (docs/CHURCH-TOOLS.md). In this
// project there are none, so there is no such room and nobody sees anything.

import { Component, useState, type ReactNode } from 'react';
import tools from '@church-tools';
import { Card } from '@/components/ui';
import { APP_NAME } from '@/lib/brand';
import { askChurch } from '@/lib/church-tools/ask';
import { toolsFor, type ToolRole } from '@/lib/church-tools/contract';

/** A tool that breaks says so, and the Office around it goes on. */
class Kept extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    return this.state.broken
      ? <p role="alert" className="text-navy">This tool stopped working. The rest of the app is not affected. Tell whoever looks after your church&rsquo;s copy.</p>
      : this.props.children;
  }
}

export function ChurchTools({ role }: { role: string }) {
  const mine = toolsFor(role, tools);
  const [open, setOpen] = useState(mine[0]?.id ?? '');
  const tool = mine.find((t) => t.id === open) ?? mine[0];
  if (!tool) return null;
  return (
    <Card className="p-5" data-panel="church-tools">
      <h2 className="text-xl font-bold text-navy">🧰 Our own tools</h2>
      <p className="mt-1 text-sm text-gray-500">Added by your church. They are not part of {APP_NAME} itself.</p>
      {mine.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose a tool">
          {mine.map((t) => (
            <button key={t.id} type="button" aria-pressed={t.id === tool.id} onClick={() => setOpen(t.id)}
              className={`tap rounded-full px-5 font-semibold ${t.id === tool.id ? 'bg-navy text-white' : 'bg-gray-100 text-navy'}`}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      <h3 className="mt-5 text-lg font-bold text-navy">{tool.label}</h3>
      <p className="mt-1 text-navy">{tool.about}</p>
      <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900" data-tool-notice>{tool.notice}</p>
      <div className="mt-4" data-church-tool={tool.id}>
        <Kept key={tool.id}><tool.Panel role={role as ToolRole} ask={(words) => askChurch(tool.id, words)} /></Kept>
      </div>
    </Card>
  );
}
