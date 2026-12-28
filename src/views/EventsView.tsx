import React from 'react';
import { CalendarDays, ChevronRight, EyeOff, MapPin, Image as ImageIcon } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { canReviewHiddenContent } from '../lib/constants';
import { formatLongDate } from '../lib/dateFormatter';
import { eventTypeLabel } from '../lib/translations';
import type { EventModel } from '../types/models';

const EventCard: React.FC<{
  event: EventModel;
  onClick: () => void;
}> = ({ event, onClick }) => {
  const { language, t } = useApp();

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white rounded-xl border border-[#E0E0E0] overflow-hidden shadow-xs hover:border-[#E53935]/50 hover:shadow-sm transition-all cursor-pointer flex flex-col sm:flex-row"
    >
      <div className="sm:w-44 h-36 sm:h-auto shrink-0 bg-[#FFEBEE] flex items-center justify-center relative overflow-hidden">
        {event.coverImageUrl ? (
          <img
            src={event.coverImageUrl}
            alt={event.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <CalendarDays className="h-10 w-10 text-[#E53935]" />
        )}
        {!event.active && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-[#212121]/80 px-2 py-0.5 text-[11px] font-semibold text-white">
            <EyeOff className="h-3 w-3" />
            {t('hidden')}
          </span>
        )}
      </div>
      <div className="flex-1 p-4 flex items-center justify-between gap-3 min-w-0">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-semibold text-[#E53935]">
            {eventTypeLabel(language, event.eventType)}
          </p>
          <h3 className="text-base font-bold text-[#212121] line-clamp-2">
            {event.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#757575]">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" />
              {formatLongDate(event.eventDate, language)}
            </span>
            {event.location && (
              <span className="inline-flex items-center gap-1 truncate max-w-full">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{event.location}</span>
              </span>
            )}
          </div>
          {event.description && (
            <p className="text-sm text-[#757575] line-clamp-2 pt-0.5">
              {event.description}
            </p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 text-[#BDBDBD] shrink-0" />
      </div>
    </button>
  );
};

export const EventsView: React.FC = () => {
  const { currentUser, events, navigate, t } = useApp();
  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);

  const activeEvents = [...events]
    .filter((e) => e.active)
    .sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime());

  const hiddenEvents = canReviewHidden
    ? [...events]
        .filter((e) => !e.active)
        .sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime())
    : [];

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('events')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        {activeEvents.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center">
            <CalendarDays className="h-10 w-10 text-[#BDBDBD] mx-auto mb-3" />
            <p className="text-sm text-[#757575]">{t('events_empty')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={() => navigate({ name: 'event_detail', eventId: event.id })}
              />
            ))}
          </div>
        )}

        {canReviewHidden && hiddenEvents.length > 0 && (
          <section className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#212121]">
              <EyeOff className="h-4 w-4 text-[#FB8C00]" />
              <h2>{t('hidden_events')}</h2>
            </div>
            <div className="space-y-3">
              {hiddenEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onClick={() => navigate({ name: 'event_detail', eventId: event.id })}
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export const EventDetailView: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { currentUser, events, eventMedia, language, t } = useApp();
  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);

  const event = events.find((e) => e.id === eventId);
  const canView = event && (event.active || canReviewHidden);

  const gallery = event
    ? eventMedia
        .filter((m) => m.eventId === event.id && (m.active || canReviewHidden))
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('event_details')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        {!canView || !event ? (
          <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center">
            <CalendarDays className="h-10 w-10 text-[#BDBDBD] mx-auto mb-3" />
            <p className="text-sm text-[#757575]">{t('no_data')}</p>
          </div>
        ) : (
          <>
            <article className="bg-white rounded-xl border border-[#E0E0E0] overflow-hidden shadow-xs">
              <div className="h-56 md:h-72 bg-[#FFEBEE] relative flex items-center justify-center overflow-hidden">
                {event.coverImageUrl ? (
                  <img
                    src={event.coverImageUrl}
                    alt={event.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <CalendarDays className="h-14 w-14 text-[#E53935]" />
                )}
                {!event.active && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#212121]/85 px-2.5 py-1 text-xs font-semibold text-white">
                    <EyeOff className="h-3.5 w-3.5" />
                    {t('hidden')}
                  </span>
                )}
              </div>

              <div className="p-5 md:p-6 space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#E53935] uppercase tracking-wide">
                    {eventTypeLabel(language, event.eventType)}
                  </p>
                  <h2 className="text-xl md:text-2xl font-bold text-[#212121]">
                    {event.title}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-4 py-3 border-y border-[#EEEEEE] text-sm text-[#757575]">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-[#E53935]" />
                    {formatLongDate(event.eventDate, language)}
                  </span>
                  {event.location && (
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#E53935]" />
                      {event.location}
                    </span>
                  )}
                </div>

                {event.description && (
                  <p className="text-[15px] leading-relaxed text-[#212121] whitespace-pre-line">
                    {event.description}
                  </p>
                )}
              </div>
            </article>

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#E53935]" />
                <h3 className="text-base font-bold text-[#212121]">{t('gallery')}</h3>
              </div>
              {gallery.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#E0E0E0] p-6 text-center text-sm text-[#757575]">
                  {t('no_gallery_images')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gallery.map((item) => (
                    <figure
                      key={item.id}
                      className="bg-white rounded-xl border border-[#E0E0E0] overflow-hidden"
                    >
                      <div className="aspect-[16/10] bg-[#FFEBEE] relative overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.caption ?? event.title}
                          className="w-full h-full object-cover"
                        />
                        {!item.active && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-[#212121]/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                            <EyeOff className="h-3 w-3" />
                            {t('hidden')}
                          </span>
                        )}
                      </div>
                      {item.caption && (
                        <figcaption className="px-3.5 py-2.5 text-sm text-[#757575]">
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};
