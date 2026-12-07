import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useGalleryNavigation from '../hooks/useGalleryNavigation';
import useGalleryScrollLock from '../hooks/useGalleryScrollLock';
import { Link, Navigate, useParams } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import YoutubePlayer from '../components/YoutubePlayer';
import {
  archiveWorks,
  getProjectBackLink,
  getWorkBySlug,
  getText,
  getVimeoEmbedUrl,
  getYoutubeEmbedUrl,
  selectedWorks,
} from '../data/work';
import { useLanguage } from '../i18n';
import { responsiveImage } from '../utils/responsiveImage';

type ProjectDetailProps = {
  /** 'page' (default): a full page. 'modal': a pop-up over the page it was opened from. */
  variant?: 'page' | 'modal';
  onClose?: () => void;
};

const getCircularOffset = (index: number, activeIndex: number, total: number) => {
  const rawOffset = index - activeIndex;
  const half = total / 2;

  if (rawOffset > half) {
    return rawOffset - total;
  }

  if (rawOffset < -half) {
    return rawOffset + total;
  }

  return rawOffset;
};

const ProjectDetail: React.FC<ProjectDetailProps> = ({ variant = 'page', onClose }) => {
  const isModal = variant === 'modal';
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // The work at /work/<slug>, e.g. /work/aigamo-kazoku.
  const { workSlug } = useParams<{ workSlug: string }>();
  const projectMatch = getWorkBySlug(workSlug);
  const [activeFrameIndex, setActiveFrameIndex] = useState<number | null>(null);
  // Pop-up only: false shows the front (video + stills), true flips to the back (details + credits).
  const [flipped, setFlipped] = useState(false);
  // Set after the first flip, so turning back to the front animates too (but opening doesn't).
  const [hasFlipped, setHasFlipped] = useState(false);
  const { language } = useLanguage();
  const galleryFrames = projectMatch?.project.stillFrames.filter(
    (frame): frame is typeof frame & { src: string } => Boolean(frame.src),
  ) || [];

  const { isMobile, swipeHandlers } = useGalleryNavigation((direction) => {
    setActiveFrameIndex((index) => index === null ? null :
      (index + direction + galleryFrames.length) % galleryFrames.length);
  });

  // One scroll lock for both the pop-up and the stills viewer (two nested locks would fight).
  useGalleryScrollLock(isModal || activeFrameIndex !== null);

  // Pop-up: Esc closes it (unless the stills viewer is open; Esc closes that first), and focus
  // starts on the close button.
  useEffect(() => {
    if (!isModal || activeFrameIndex !== null) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModal, activeFrameIndex, onClose]);

  useEffect(() => {
    if (isModal) closeButtonRef.current?.focus({ preventScroll: true });
  }, [isModal]);

  useEffect(() => {
    if (activeFrameIndex === null) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveFrameIndex(null);
        return;
      }

      if (event.key === 'ArrowRight') {
        setActiveFrameIndex((currentIndex) =>
          currentIndex === null ? currentIndex : (currentIndex + 1) % galleryFrames.length,
        );
      }

      if (event.key === 'ArrowLeft') {
        setActiveFrameIndex((currentIndex) =>
          currentIndex === null ? currentIndex : (currentIndex - 1 + galleryFrames.length) % galleryFrames.length,
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeFrameIndex, galleryFrames.length]);

  if (!projectMatch) {
    return <Navigate to="/work" replace />;
  }

  const { category, project } = projectMatch;
  const getEmbedUrl = (videoType: 'youtube' | 'vimeo' | 'local', videoUrl?: string) => {
    if (!videoUrl) {
      return '';
    }

    if (videoType === 'youtube') {
      return getYoutubeEmbedUrl(videoUrl);
    }

    if (videoType === 'vimeo') {
      return getVimeoEmbedUrl(videoUrl);
    }

    return '';
  };

  const embedUrl = getEmbedUrl(project.videoType, project.videoUrl);
  const secondaryEmbedUrl =
    project.secondaryVideoUrl ? getEmbedUrl(project.videoType, project.secondaryVideoUrl) : '';
  const videoItems = project.videos?.length
    ? project.videos.map((video) => ({
        ...video,
        embedUrl: getEmbedUrl(video.videoType, video.videoUrl),
      }))
    : project.videoUrl
      ? [
          {
            title: project.title,
            videoType: project.videoType,
            videoUrl: project.videoUrl,
            embedUrl,
          },
          ...(project.secondaryVideoUrl
            ? [
                {
                  title:
                    language === 'ja'
                      ? { en: `${getText(project.title, 'en')} alternate video`, ja: `${getText(project.title, 'ja')} 別バージョン` }
                      : { en: `${getText(project.title, 'en')} alternate video`, ja: `${getText(project.title, 'ja')} 別バージョン` },
                  videoType: project.videoType,
                  videoUrl: project.secondaryVideoUrl,
                  embedUrl: secondaryEmbedUrl,
                },
              ]
            : []),
        ]
      : [];
  const hasSingleVideo = videoItems.length === 1;
  const isAigamoProject = project.slug === 'aigamo-documentary';
  const displayTitle = getText(project.title, language);
  const shouldCenterLastVideo = videoItems.length > 1 && videoItems.length % 2 === 1;
  const activeFrame = activeFrameIndex !== null ? galleryFrames[activeFrameIndex] : null;
  const activeGalleryIndex = activeFrameIndex ?? 0;
  const backLinkTo = getProjectBackLink(category.slug, project.slug);
  const descriptionClassName = `project-detail__description work-fade visible${videoItems.length ? '' : ' project-detail__description--plain'}`;
  const projectTitle = getText(project.title, language);
  const backToWork =
    backLinkTo === '/work#archive'
      ? language === 'ja' ? 'アーカイブへ戻る' : 'Back to Archive'
      : language === 'ja' ? '作品一覧へ戻る' : 'Back to Work';
  const mediaComingSoon = language === 'ja' ? '準備中' : 'Media coming soon';
  const photoSlot = language === 'ja' ? '写真枠' : 'Photo slot';
  const photoPlaceholder = language === 'ja' ? '写真プレースホルダー' : 'Photo placeholder';
  const previousPhoto = language === 'ja' ? '前の写真' : 'Previous photo';
  const nextPhoto = language === 'ja' ? '次の写真' : 'Next photo';
  const openPrefix = language === 'ja' ? '' : 'Open ';
  const dialogLabel = language === 'ja' ? `${projectTitle} 画像ビューア` : `${projectTitle} image viewer`;
  const stillsLabel = language === 'ja' ? `${projectTitle} スチル一覧` : `${projectTitle} still frames`;
  const description = getText(project.description, language);
  const descriptionSection = description ? (
    <section className={descriptionClassName}>
      <p>{description}</p>
    </section>
  ) : null;
  const stillsSection = project.stillFrames.length ? (
    <section
      className={`project-detail__stills work-fade visible${isAigamoProject ? ' project-detail__stills--gallery' : ''}`}
      aria-label={stillsLabel}
    >
      {project.stillFrames.map((frame) => {
        const frameAlt = getText(frame.alt, language);
        return (
          <figure
            className={`project-detail__still${frame.solidBackground ? ' project-detail__still--solid' : ''}`}
            key={frame.src || frameAlt}
          >
            {frame.src ? (
              <button
                type="button"
                className="project-detail__still-button"
                onClick={() => {
                  const nextIndex = galleryFrames.findIndex((galleryFrame) => galleryFrame.src === frame.src);
                  setActiveFrameIndex(nextIndex === -1 ? null : nextIndex);
                }}
                aria-label={language === 'ja' ? `${frameAlt} を開く` : `${openPrefix}${frameAlt}`}
              >
                <img
                  className={frame.solidBackground ? 'project-detail__still-image--solid' : undefined}
                  {...responsiveImage(frame.src, '(max-width: 700px) 100vw, 400px')}
                  alt={frameAlt}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </button>
            ) : (
              <div className="project-detail__media-placeholder" aria-label={frameAlt}>
                <span>{getText(frame.label, language) || photoSlot}</span>
                <small>{photoPlaceholder}</small>
              </div>
            )}
          </figure>
        );
      })}
    </section>
  ) : null;
  const videoSection = videoItems.length ? (
    <section className="project-detail__video work-fade visible">
      <div
        className={`project-detail__video-grid${hasSingleVideo ? ' project-detail__video-grid--single' : ''}`}
      >
        {videoItems.map((video, index) => (
          <div
            className={`project-detail__video-frame${shouldCenterLastVideo && index === videoItems.length - 1 ? ' project-detail__video-frame--centered' : ''}`}
            key={`${getText(video.title, 'en')}-${index}`}
          >
            {video.videoType === 'youtube' ? (
              <YoutubePlayer
                embedUrl={video.embedUrl}
                title={getText(video.title, language)}
                poster={index === 0 && !project.videos?.length && project.thumbnail.type === 'image'
                  ? project.thumbnail.src
                  : undefined}
              />
            ) : video.videoType === 'vimeo' ? (
              <iframe
                src={video.embedUrl}
                title={getText(video.title, language)}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
              ></iframe>
            ) : (
              <video
                src={video.videoUrl}
                controls
                playsInline
                preload="metadata"
                aria-label={getText(video.title, language)}
              />
            )}
          </div>
        ))}
      </div>
    </section>
  ) : galleryFrames.length ? null : (
    <section className={descriptionClassName}>
      <p>{mediaComingSoon}</p>
    </section>
  );

  const lightbox = activeFrame ? createPortal(
          <div
            className="project-detail__lightbox project-detail__lightbox--carousel"
            role="dialog"
            aria-modal="true"
            aria-label={dialogLabel}
          >
            <button
              type="button"
              className="project-detail__lightbox-backdrop"
              onClick={() => setActiveFrameIndex(null)}
              aria-label={language === 'ja' ? '画像ビューアを閉じる' : 'Close image viewer'}
            />
            <button
              type="button"
              className="project-detail__lightbox-close"
              onClick={() => setActiveFrameIndex(null)}
              aria-label={language === 'ja' ? '画像ビューアを閉じる' : 'Close image viewer'}
            >
              ×
            </button>
            {galleryFrames.length > 1 ? (
              <button
                type="button"
                className="project-detail__lightbox-nav project-detail__lightbox-nav--prev"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveFrameIndex((currentIndex) =>
                    currentIndex === null ? currentIndex : (currentIndex - 1 + galleryFrames.length) % galleryFrames.length,
                  );
                }}
                aria-label={previousPhoto}
              >
                &#8249;
              </button>
            ) : null}
            <span className="gallery-count" aria-live="polite">{activeGalleryIndex + 1} / {galleryFrames.length}</span>
            <div className="project-detail__lightbox-stage" {...swipeHandlers}>
              {galleryFrames.map((frame, index) => {
                const offset = getCircularOffset(index, activeGalleryIndex, galleryFrames.length);
                const isVisible = isMobile ? offset === 0 : Math.abs(offset) <= 2;
                if (!isVisible) return null;

                return (
                  <button
                    key={frame.src}
                    type="button"
                    className={`project-detail__lightbox-card${offset === 0 ? ' project-detail__lightbox-card--active' : ''}`}
                    style={{ '--project-lightbox-offset': offset } as React.CSSProperties}
                    onClick={() => setActiveFrameIndex(index)}
                    aria-label={getText(frame.alt, language)}
                    aria-hidden={!isVisible}
                    tabIndex={isVisible ? 0 : -1}
                  >
                    <img {...responsiveImage(frame.src, '80vw')} alt={getText(frame.alt, language)} decoding="async" draggable={false} />
                  </button>
                );
              })}
            </div>
            {galleryFrames.length > 1 ? (
              <button
                type="button"
                className="project-detail__lightbox-nav project-detail__lightbox-nav--next"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveFrameIndex((currentIndex) =>
                    currentIndex === null ? currentIndex : (currentIndex + 1) % galleryFrames.length,
                  );
                }}
                aria-label={nextPhoto}
              >
                &#8250;
              </button>
            ) : null}
          </div>,
          document.body,
        ) : null;

  // Video first, then the stills underneath.
  const mediaSections = (
    <>
      {videoSection}
      {stillsSection}
    </>
  );

  if (isModal) {
    const card = [...selectedWorks, ...archiveWorks].find(
      (item) => item.categorySlug === category.slug && item.projectSlug === project.slug,
    );
    const ja = language === 'ja';
    const client = getText(card?.client, language);
    const closeLabel = ja ? '閉じる' : 'Close';
    const modalTitle = card ? getText(card.title, language) : displayTitle;
    const kind = card ? getText(card.kind, language) : '';
    const credits = project.credits ?? [];
    // Archive projects don't list credits.
    const showCredits = !archiveWorks.some(
      (item) => item.categorySlug === category.slug && item.projectSlug === project.slug,
    );
    const details = [
      { label: ja ? '種類' : 'Type', value: kind },
      { label: ja ? 'クライアント' : 'Client', value: client },
      { label: ja ? 'プロジェクト' : 'Project', value: displayTitle },
    ].filter((row) => row.value);

    const titleBlock = (id?: string) => (
      <div>
        <h2 id={id} className="project-modal__title">
          {client && (
            <>
              {client}
              <span className="project-modal__dash"> — </span>
            </>
          )}
          {modalTitle}
        </h2>
        {kind && (
          <p className="project-modal__meta">
            {kind}
            {card?.note && ` · ${getText(card.note, language)}`}
          </p>
        )}
      </div>
    );

    return (
      <div className="project-modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
        <button type="button" className="project-modal__backdrop" onClick={onClose} aria-label={closeLabel} tabIndex={-1} />
        <div className="project-modal__panel">
          <div className={`project-modal__flipper${flipped ? ' is-flipped' : hasFlipped ? ' is-unflipped' : ''}`}>
            <span className="project-modal__edge project-modal__edge--left" aria-hidden="true" />
            <span className="project-modal__edge project-modal__edge--right" aria-hidden="true" />
            {/* Front: the film, then its stills. */}
            <div className="project-modal__face project-modal__face--front" inert={flipped}>
              <header className="project-modal__header">
                {titleBlock('project-modal-title')}
                <div className="project-modal__actions">
                  <button type="button" className="project-modal__flip" onClick={() => { setFlipped(true); setHasFlipped(true); }}>
                    <span className="project-modal__flip-line" aria-hidden="true" />
                    {ja ? '詳細' : 'Details'} <span aria-hidden="true">→</span>
                  </button>
                  <button ref={closeButtonRef} type="button" className="project-modal__close" onClick={onClose} aria-label={closeLabel}>
                    ×
                  </button>
                </div>
              </header>
              <div className="project-modal__body">{mediaSections}</div>
            </div>

            {/* Back: what the project is, details and credits. */}
            <div className="project-modal__face project-modal__face--back" inert={!flipped}>
              <header className="project-modal__header">
                {titleBlock()}
                <div className="project-modal__actions">
                  <button type="button" className="project-modal__flip" onClick={() => setFlipped(false)}>
                    <span aria-hidden="true">←</span> {ja ? '戻る' : 'Back'}
                    <span className="project-modal__flip-line" aria-hidden="true" />
                  </button>
                  <button type="button" className="project-modal__close" onClick={onClose} aria-label={closeLabel}>
                    ×
                  </button>
                </div>
              </header>
              <div className="project-modal__body project-modal__details">
                {description && (
                  <section className="project-modal__about">
                    <h3>{ja ? '概要' : 'About'}</h3>
                    <p>{description}</p>
                  </section>
                )}
                {details.length > 0 && (
                  <section>
                    <h3>{ja ? '詳細' : 'Details'}</h3>
                    <dl className="project-modal__list">
                      {details.map((row) => (
                        <div key={row.label}>
                          <dt>{row.label}</dt>
                          <dd>{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
                {showCredits && (
                  <section>
                    <h3>{ja ? 'クレジット' : 'Credits'}</h3>
                    {credits.length ? (
                      <dl className="project-modal__list">
                        {credits.map((credit) => (
                          <div key={`${getText(credit.role, 'en')}-${credit.name}`}>
                            <dt>{getText(credit.role, language)}</dt>
                            <dd>{credit.name}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="project-modal__empty">{ja ? 'クレジットは近日掲載' : 'Credits coming soon'}</p>
                    )}
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
        {lightbox}
      </div>
    );
  }

  return (
    <main className="page page--project">
      <div className="page-content page-content--project">
        <div className="project-detail__header work-fade visible">
          <Link to={backLinkTo} className="project-detail__back-link">
            {backToWork}
          </Link>
          <h1>{displayTitle}</h1>
        </div>

        {mediaSections}
        {descriptionSection}

        {lightbox}

        <SiteFooter />
      </div>
    </main>
  );
};

export default ProjectDetail;
