import React, { useEffect, useRef } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import useGalleryScrollLock from '../hooks/useGalleryScrollLock';
import { getPlaygroundTool } from '../data/playground';
import { getText } from '../data/work';
import { useLanguage } from '../i18n';

type PlaygroundToolProps = {
  /** 'modal': a pop-up over the Playground (opened from its card); 'page': its own page (a direct link). */
  variant?: 'page' | 'modal';
  onClose?: () => void;
};

/* One Playground tool, running right here in a frame.
   - embedUrl: the web app shown in the frame; externalUrl: an "Open in new tab" link.
   - status 'coming-soon': a placeholder instead.
   As a pop-up the tool fills the panel, which always fits on screen. */
const PlaygroundTool: React.FC<PlaygroundToolProps> = ({ variant = 'page', onClose }) => {
  const isModal = variant === 'modal';
  const { toolSlug } = useParams<{ toolSlug: string }>();
  const tool = getPlaygroundTool(toolSlug);
  const { language } = useLanguage();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useGalleryScrollLock(isModal);

  // Pop-up: Esc closes it, and focus starts on the close button.
  useEffect(() => {
    if (!isModal) return undefined;
    closeButtonRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModal, onClose]);

  if (!tool) {
    return <Navigate to="/playground" replace />;
  }

  const ja = language === 'ja';
  const title = getText(tool.title, language);
  const comingSoon = tool.status === 'coming-soon';

  const externalLink = !comingSoon && tool.externalUrl ? (
    <a className="playground-tool__external-link" href={tool.externalUrl} target="_blank" rel="noreferrer">
      {ja ? '新しいタブで開く ↗' : 'Open in new tab ↗'}
    </a>
  ) : null;

  const content = comingSoon ? (
    <div className="playground-tool__stage">
      <div className="work-card__placeholder">{ja ? '近日公開' : 'Coming Soon'}</div>
    </div>
  ) : (
    tool.embedUrl && (
      <div className="playground-tool__frame">
        <iframe src={tool.embedUrl} title={title} allow="clipboard-write; fullscreen" />
      </div>
    )
  );

  if (isModal) {
    const closeLabel = ja ? '閉じる' : 'Close';
    return (
      <div className="project-modal" role="dialog" aria-modal="true" aria-labelledby="tool-modal-title">
        <button type="button" className="project-modal__backdrop" onClick={onClose} aria-label={closeLabel} tabIndex={-1} />
        <div className="project-modal__panel project-modal__panel--tool">
          <header className="project-modal__header">
            <h2 id="tool-modal-title" className="project-modal__title">{title}</h2>
            <div className="project-modal__actions">
              {externalLink}
              <button ref={closeButtonRef} type="button" className="project-modal__close" onClick={onClose} aria-label={closeLabel}>
                ×
              </button>
            </div>
          </header>
          <div className="project-modal__tool">{content}</div>
        </div>
      </div>
    );
  }

  return (
    <main className="page page--project">
      <div className="page-content page-content--project page-content--tool">
        <div className="project-detail__header work-fade visible">
          <Link to="/playground" className="project-detail__back-link">
            {ja ? 'プレイグラウンドへ戻る' : 'Back to Playground'}
          </Link>
          <h1>{title}</h1>
        </div>

        {externalLink && <p className="playground-tool__external">{externalLink}</p>}

        {content}

        <SiteFooter />
      </div>
    </main>
  );
};

export default PlaygroundTool;
