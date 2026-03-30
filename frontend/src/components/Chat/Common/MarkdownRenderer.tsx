import React, { useEffect, useRef, useState, memo, useCallback } from 'react';
import styled, { createGlobalStyle, css } from 'styled-components';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import mermaid from 'mermaid';
import 'katex/dist/katex.min.css';

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  fontFamily: 'Monoca, Consolas, Courier New, monospace',
});

const MarkdownContainer = styled.div`
  line-height: 1.6;
  font-size: 14px;
  color: inherit;
  
  // 性能优化
  will-change: auto;
  contain: layout style paint;
  
  h1 { font-size: 1.5em; margin: 16px 0 10px 0; border-bottom: 1px solid; opacity: 0.8; padding-bottom: 8px; }
  h2 { font-size: 1.3em; margin: 14px 0 8px 0; border-bottom: 1px solid; opacity: 0.7; padding-bottom: 6px; }
  h3 { font-size: 1.15em; margin: 12px 0 6px 0; }
  h4, h5, h6 { font-size: 1.05em; margin: 10px 0 4px 0; }
  
  p { margin: 10px 0; min-height: 1.4em; }
  
  ul, ol { margin: 10px 0; padding-left: 24px; }
  li { margin: 4px 0; line-height: 1.5; }
  
  blockquote {
    margin: 12px 0;
    padding: 10px 16px;
    background: rgba(255, 255, 255, 0.1);
    border-left: 3px solid;
    border-radius: 0 6px 6px 0;
    color: #4b5563;
    
    p { margin: 0; }
  }
  
  .inline-code {
    background: rgba(255, 255, 255, 0.2);
    padding: 2px 6px;
    border-radius: 3px;
    font-family: monospace;
    font-size: 0.9em;
    color: inherit;
    border: 1px solid rgba(255, 255, 255, 0.3);
  }
  
  .code-block {
    margin: 12px 0;
    background: #1e293b;
    border-radius: 6px;
    overflow: hidden;
    font-family: monospace;
    font-size: 12px;
    line-height: 1.5;
  }
  
  .code-block-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: #0f172a;
    border-bottom: 1px solid #334155;
    font-size: 11px;
  }
  
  .code-lang {
    color: #94a3b8;
    text-transform: uppercase;
    font-weight: 600;
  }
  
  .code-body {
    padding: 12px;
    overflow-x: auto;
    white-space: pre;
    color: #e2e8f0;
  }
  
  .mermaid-placeholder {
    margin: 16px 0;
    padding: 16px;
    background: rgba(255, 255, 255, 0.1);
    border: 1px dashed rgba(255, 255, 255, 0.3);
    border-radius: 6px;
    text-align: center;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
    
    &:hover {
      background: rgba(255, 255, 255, 0.15);
      border-color: #60a5fa;
    }
    
    &.rendering {
      background: rgba(251, 191, 36, 0.2);
      border-color: #fbbf24;
    }
    
    &.rendered {
      background: rgba(34, 197, 94, 0.1);
      border-color: #22c55e;
    }
    
    &.error {
      background: rgba(239, 68, 68, 0.1);
      border-color: #ef4444;
    }
  }
  
  .mermaid-rendered {
    margin: 16px 0;
    padding: 16px;
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 6px;
    overflow-x: auto;
    
    svg {
      max-width: 100%;
      height: auto;
    }
  }
  
  .katex-display {
    margin: 12px 0;
    overflow-x: auto;
    padding: 12px;
    background: rgba(0, 0, 0, 0.2);
    border-radius: 6px;
    font-size: 1.1em;
  }
  
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 12px 0;
    font-size: 13px;
    border-radius: 6px;
    overflow: hidden;
  }
  
  th, td {
    border: 1px solid rgba(255, 255, 255, 0.2);
    padding: 8px 12px;
    text-align: left;
  }
  
  th { background: rgba(255, 255, 255, 0.1); font-weight: 600; }
  tr:nth-child(even) { background: rgba(255, 255, 255, 0.05); }
  
  a { color: #60a5fa; text-decoration: none; &:hover { text-decoration: underline; } }
  
  img { max-width: 100%; height: auto; border-radius: 6px; margin: 10px 0; }
  
  hr { border: none; border-top: 1px solid rgba(255, 255, 255, 0.2); margin: 20px 0; }
  
  strong { font-weight: 600; }
  em { font-style: italic; }
  del { text-decoration: line-through; opacity: 0.7; }
`;

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

interface MermaidState {
  status: 'placeholder' | 'rendering' | 'rendered' | 'error';
  svg?: string;
  error?: string;
}

const MermaidDiagram: React.FC<{ code: string; key: string }> = memo(({ code }) => {
  const [state, setState] = useState<MermaidState>({ status: 'placeholder' });
  const containerRef = useRef<HTMLDivElement>(null);
  const hasInteracted = useRef(false);

  const renderDiagram = useCallback(async () => {
    if (hasInteracted.current) return;
    hasInteracted.current = true;
    
    setState({ status: 'rendering' });
    
    try {
      const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
      await mermaid.waitForHydration;
      const { svg } = await mermaid.render(id, code);
      setState({ status: 'rendered', svg });
    } catch (err) {
      setState({ status: 'error', error: err instanceof Error ? err.message : 'Render failed' });
    }
  }, [code]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && state.status === 'placeholder') {
          renderDiagram();
        }
      },
      { rootMargin: '200px', threshold: 0 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [renderDiagram, state.status]);

  if (state.status === 'placeholder') {
    return (
      <div 
        ref={containerRef}
        className="mermaid-placeholder"
        onClick={renderDiagram}
      >
        📊 点击渲染流程图
      </div>
    );
  }

  if (state.status === 'rendering') {
    return (
      <div className="mermaid-placeholder rendering">
        ⏳ 渲染中...
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="mermaid-placeholder error">
        ⚠️ {state.error || '渲染失败'}
        <button 
          onClick={() => setState({ status: 'placeholder' })}
          style={{ marginLeft: '12px', padding: '4px 8px', fontSize: '11px', cursor: 'pointer' }}
        >
          重试
        </button>
      </div>
    );
  }

  return (
    <div className="mermaid-rendered" ref={containerRef}>
      <div dangerouslySetInnerHTML={{ __html: state.svg || '' }} />
    </div>
  );
});

MermaidDiagram.displayName = 'MermaidDiagram';

const CodeBlock: React.FC<{ language: string; code: string }> = memo(({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  }, [code]);

  const displayCode = code.length > 2000 ? code.slice(0, 2000) + '\n... (truncated)' : code;

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-lang">{language}</span>
        <button
          onClick={handleCopy}
          style={{
            background: copied ? '#22c55e' : 'transparent',
            border: 'none',
            color: copied ? '#fff' : '#94a3b8',
            cursor: 'pointer',
            fontSize: '11px',
            padding: '4px 8px',
            borderRadius: '4px'
          }}
        >
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
      </div>
      <div className="code-body">{displayCode}</div>
    </div>
  );
});

CodeBlock.displayName = 'CodeBlock';

const MarkdownRenderer: React.FC<MarkdownRendererProps> = memo(({ content, className }) => {
  const renderCodeBlock = useCallback((language: string, code: string) => {
    return <CodeBlock language={language} code={code} />;
  }, []);

  const renderKaTeX = useCallback((math: string) => {
    try {
      const html = require('katex').renderToString(math, { displayMode: true, throwOnError: false });
      return <div className="katex-display" dangerouslySetInnerHTML={{ __html: html }} />;
    } catch {
      return <div className="katex-display" style={{ color: '#dc2626' }}>Math render failed</div>;
    }
  }, []);

  return (
    <MarkdownContainer className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code: ({ node, inline, className, children }) => {
            if (inline) {
              return <code className="inline-code">{children}</code>;
            }
            
            const code = String(children).replace(/\n$/, '');
            const language = className?.replace('language-', '') || 'text';
            
            if (language === 'mermaid') {
              return <MermaidDiagram key={`mermaid-${code.slice(0, 20)}`} code={code} />;
            }
            
            if (language === 'katex' || language === 'math') {
              return renderKaTeX(code);
            }
            
            return renderCodeBlock(language, code);
          },
          pre: ({ children }) => <>{children}</>,
          p: ({ children }) => {
            const hasBlockElements = React.Children.toArray(children).some(
              child => typeof child === 'object' && child !== null && 'type' in child && 
              ['ul', 'ol', 'pre', 'blockquote', 'div'].includes((child as any).type?.name || '')
            );
            return hasBlockElements ? <>{children}</> : <p>{children}</p>;
          },
          table: ({ children }) => (
            <div style={{ overflowX: 'auto' }}>
              <table>{children}</table>
            </div>
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </MarkdownContainer>
  );
});

MarkdownRenderer.displayName = 'MarkdownRenderer';

export default MarkdownRenderer;
