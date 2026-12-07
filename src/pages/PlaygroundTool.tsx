import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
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

/* The tool as it looks in a full browser window, shrunk to fit the pop-up: the frame is given
   the window's own size (so the tool lays itself out exactly as it would full screen, same
   shape) and then scaled down evenly until it fits under the pop-up's header. Clicks, typing
   and file drops still work normally inside it. */
const useScreenFit = (rootRef: React.RefObject<HTMLElement | null>, headerRef: React.RefObject<HTMLElement | null>, enabled: boolean) => {
  const [fit, setFit] = useState({ width: window.innerWidth, height: window.innerHeight, scale: 1 });

  useLayoutEffect(() => {
    const root = rootRef.current;
    const header = headerRef.current;
    if (!enabled || !root || !header) return undefined;

    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const style = getComputedStyle(root);
      const toolPad = parseFloat(getComputedStyle(root).getPropertyValue('--tool-pad')) || 0;
      const availWidth = root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - toolPad * 2 - 2;
      const availHeight = root.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - header.offsetHeight - toolPad - 2;
      const scale = Math.max(0.2, Math.min(availWidth / width, availHeight / height, 1));
      setFit({ width, height, scale });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    observer.observe(header);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [rootRef, headerRef, enabled]);

  return fit;
};

/* One Playground tool, running right here in a frame.
   - embedUrl: the web app shown in the frame; externalUrl: an "Open in new tab" link.
   - status 'coming-soon': a placeholder instead.
   As a pop-up the tool shows a whole browser window's worth, scaled to fit on screen. */
const PlaygroundTool: React.FC<PlaygroundToolProps> = ({ variant = 'page', onClose }) => {
  const isModal = variant === 'modal';
  const { toolSlug } = useParams<{ toolSlug: string }>();
  const tool = getPlaygroundTool(toolSlug);
  const { language } = useLanguage();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const fit = useScreenFit(modalRef, headerRef, isModal);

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
    const screen = !comingSoon && tool.embedUrl ? (
      <div className="playground-tool__screen" style={{ width: fit.width * fit.scale, height: fit.height * fit.scale }}>
        <iframe
          src={tool.embedUrl}
          title={title}
          allow="clipboard-write; fullscreen"
          style={{ width: fit.width, height: fit.height, transform: `scale(${fit.scale})` }}
        />
      </div>
    ) : content;
    return (
      <div ref={modalRef} className="project-modal project-modal--tool" role="dialog" aria-modal="true" aria-labelledby="tool-modal-title">
        <button type="button" className="project-modal__backdrop" onClick={onClose} aria-label={closeLabel} tabIndex={-1} />
        <div className="project-modal__panel project-modal__panel--tool">
          <header ref={headerRef} className="project-modal__header">
            <h2 id="tool-modal-title" className="project-modal__title">{title}</h2>
            <div className="project-modal__actions">
              {externalLink}
              <button ref={closeButtonRef} type="button" className="project-modal__close" onClick={onClose} aria-label={closeLabel}>
                ×
              </button>
            </div>
          </header>
          <div className="project-modal__tool">{screen}</div>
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
