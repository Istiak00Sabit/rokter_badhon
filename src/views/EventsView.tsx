import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  EyeOff,
  MapPin,
  Image as ImageIcon,
  Camera,
  ImagePlus,
  Plus,
  Pencil,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ImageUrlModal } from '../components/ImageUrlModal';
import { useApp } from '../context/AppContext';
import { canReviewHiddenContent } from '../lib/constants';
import { formatLongDate } from '../lib/dateFormatter';
import { eventTypeLabel } from '../lib/translations';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import type { EventModel, EventType } from '../types/models';

const EVENT_TYPES: EventType[] = [
  'blood_donation_campaign',
  'meeting',
  'awareness_program',
  'social_activity',
  'celebration',
  'emergency_activity',
  'other',
];

const EventCard: React.FC<{
  event: EventModel;
  onClick: () => void;
}> = ({ event, onClick }) => {
  const { language, t } = useApp();
  const safeCover = sanitizeImageUrl(event.coverImageUrl);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left surface-card-interactive rounded-[20px] border border-[#181314]/5 overflow-hidden cursor-pointer flex flex-col sm:flex-row"
    >
      <div className="sm:w-48 h-40 sm:h-auto shrink-0 bg-[#FDE8EA] flex items-center justify-center relative overflow-hidden">
        {safeCover ? (
          <img
            src={safeCover}
            alt={event.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <CalendarDays className="h-10 w-10 text-[#C81E2B]" />
        )}
        {!event.active && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-[#181314]/85 px-2 py-0.5 text-[11px] font-semibold text-white">
            <EyeOff className="h-3 w-3" />
            {t('hidden')}
          </span>
        )}
      </div>
      <div className="flex-1 p-4 sm:p-5 flex items-center justify-between gap-3 min-w-0">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-bold text-[#C81E2B]">
            {eventTypeLabel(language, event.eventType)}
          </p>
          <h3 className="text-base font-bold text-[#181314] line-clamp-2 leading-snug">
            {event.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#635B5C]">
            <span>{formatLongDate(event.eventDate, language)}</span>
            {event.location && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-full">{event.location}</span>
              </>
            )}
          </div>
          {event.description && (
            <p className="text-sm text-[#635B5C] line-clamp-2 pt-0.5 leading-relaxed">
              {event.description}
            </p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 text-[#635B5C]/60 shrink-0" />
      </div>
    </button>
  );
};

interface EventEditorModalProps {
  open: boolean;
  editing?: EventModel | null;
  onClose: () => void;
}

const EventEditorModal: React.FC<EventEditorModalProps> = ({ open, editing, onClose }) => {
  const { saveEvent, showToast, language, t } = useApp();
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<EventType>('blood_donation_campaign');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? '');
      setEventType(editing?.eventType ?? 'blood_donation_campaign');
      setEventDate(
        editing?.eventDate
          ? new Date(editing.eventDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      );
      setLocation(editing?.location ?? '');
      setDescription(editing?.description ?? '');
      setCoverImageUrl(editing?.coverImageUrl ?? '');
      setActive(editing ? editing.active : true);
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveEvent({
      id: editing?.id,
      title,
      eventType,
      eventDate: new Date(`${eventDate}T10:00:00Z`).toISOString(),
      location: location.trim() || null,
      description: description.trim() || null,
      coverImageUrl: coverImageUrl.trim() || null,
      active,
    });
    setSaving(false);
    if (res.ok) {
      showToast(
        language === 'bn'
          ? editing
            ? 'ইভেন্ট হালনাগাদ হয়েছে।'
            : 'নতুন ইভেন্ট সংরক্ষিত হয়েছে।'
          : editing
            ? 'Event updated.'
            : 'Event saved to Firestore.',
        'success',
      );
      onClose();
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#181314]">
            {editing
              ? language === 'bn'
                ? 'ইভেন্ট সম্পাদনা'
                : 'Edit Event'
              : language === 'bn'
                ? 'নতুন ইভেন্ট তৈরি করুন'
                : 'Create Event'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 text-[#635B5C] hover:text-[#181314] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181314] mb-1">
            {language === 'bn' ? 'শিরোনাম' : 'Title'} *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#181314] mb-1">
              {language === 'bn' ? 'ধরন' : 'Type'}
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm bg-white focus:border-[#C81E2B] focus:outline-none"
            >
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {eventTypeLabel(language, type)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#181314] mb-1">
              {language === 'bn' ? 'তারিখ' : 'Date'} *
            </label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181314] mb-1">{t('location')}</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181314] mb-1">
            {language === 'bn' ? 'কভার ছবির লিংক (https://)' : 'Cover Image URL (https://)'}
          </label>
          <input
            type="url"
            placeholder="https://..."
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181314] mb-1">
            {language === 'bn' ? 'বিবরণ' : 'Description'}
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-[#181314]/15 px-3.5 py-2.5 text-sm focus:border-[#C81E2B] focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm font-medium text-[#181314] cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 accent-[#C81E2B]"
          />
          <span>{language === 'bn' ? 'সবার জন্য দৃশ্যমান রাখুন' : 'Visible to all members'}</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-[#635B5C] hover:bg-[#F7F4F3] cursor-pointer">
            {t('cancel')}
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
            {saving ? t('loading') : t('save')}
          </button>
        </div>
      </form>
    </div>
  );
};

export const EventsView: React.FC = () => {
  const { currentUser, canManageAdmin, events, navigate, language, t } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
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
    <div className="min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={t('events')}
        showBack
        right={
          canManageAdmin ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-8 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'নতুন' : 'New'}</span>
            </button>
          ) : undefined
        }
      />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 animate-fade-up">
        {activeEvents.length === 0 ? (
          <div className="surface-card rounded-[24px] p-12 text-center">
            <CalendarDays className="h-10 w-10 text-[#D8D1D0] mx-auto mb-3" />
            <p className="text-sm text-[#635B5C]">{t('events_empty')}</p>
          </div>
        ) : (
          <div className="space-y-3.5">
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
            <div className="flex items-center gap-2 text-sm font-bold text-[#181314]">
              <EyeOff className="h-4 w-4 text-[#C2410C]" />
              <h2>{t('hidden_events')}</h2>
            </div>
            <div className="space-y-3.5">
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

      <EventEditorModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
};

export const EventDetailView: React.FC<{ eventId: string }> = ({ eventId }) => {
  const {
    currentUser,
    canManageAdmin,
    events,
    eventMedia,
    language,
    t,
    canManageMedia,
    updateEventCoverPhoto,
    addEventMedia,
    showToast,
  } = useApp();
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const canReviewHidden = canReviewHiddenContent(currentUser?.accessRole);
  const event = events.find((e) => e.id === eventId);
  const canView = event && (event.active || canReviewHidden);

  const gallery = event
    ? eventMedia
        .filter((m) => m.eventId === event.id && (m.active || canReviewHidden))
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  const safeCover = event ? sanitizeImageUrl(event.coverImageUrl) : null;

  return (
    <div className="min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={t('event_details')}
        showBack
        right={
          canManageAdmin && event ? (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="h-8 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
            </button>
          ) : undefined
        }
      />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 animate-fade-up">
        {!canView || !event ? (
          <div className="surface-card rounded-[24px] p-12 text-center">
            <CalendarDays className="h-10 w-10 text-[#D8D1D0] mx-auto mb-3" />
            <p className="text-sm text-[#635B5C]">{t('no_data')}</p>
          </div>
        ) : (
          <>
            <article className="surface-card rounded-[24px] border border-[#181314]/5 overflow-hidden">
              <div className="h-60 md:h-80 bg-[#FDE8EA] relative flex items-center justify-center overflow-hidden">
                {safeCover ? (
                  <img
                    src={safeCover}
                    alt={event.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <CalendarDays className="h-14 w-14 text-[#C81E2B]" />
                )}
                {!event.active && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-[#181314]/85 px-2.5 py-1 text-xs font-semibold text-white">
                    <EyeOff className="h-3.5 w-3.5" />
                    {t('hidden')}
                  </span>
                )}
                {canManageMedia && (
                  <button
                    type="button"
                    onClick={() => setCoverModalOpen(true)}
                    className="absolute bottom-3 right-3 h-9 px-3.5 rounded-xl bg-white/95 hover:bg-white text-[#181314] text-xs font-bold inline-flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#C81E2B]" />
                    <span>{language === 'bn' ? 'কভার ছবি' : 'Cover URL'}</span>
                  </button>
                )}
              </div>

              <div className="p-5 md:p-7 space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#C81E2B]">
                    {eventTypeLabel(language, event.eventType)}
                  </p>
                  <h2 className="text-xl md:text-2xl font-extrabold text-[#181314] tracking-tight">
                    {event.title}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 py-3 border-y border-[#181314]/7 text-sm text-[#635B5C]">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-[#C81E2B]" />
                    {formatLongDate(event.eventDate, language)}
                  </span>
                  {event.location && (
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#C81E2B]" />
                      {event.location}
                    </span>
                  )}
                </div>

                {event.description && (
                  <p className="text-[15px] leading-relaxed text-[#181314] whitespace-pre-line">
                    {event.description}
                  </p>
                )}
              </div>
            </article>

            <section className="space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4.5 w-4.5 text-[#C81E2B]" />
                  <h3 className="text-lg font-bold text-[#181314] tracking-tight">{t('gallery')}</h3>
                </div>
                {canManageMedia && (
                  <button
                    type="button"
                    onClick={() => setGalleryModalOpen(true)}
                    className="h-9 px-3.5 rounded-xl bg-[#FDE8EA] hover:bg-[#C81E2B] text-[#C81E2B] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'ছবি যোগ করুন' : 'Add Photo URL'}</span>
                  </button>
                )}
              </div>
              {gallery.length === 0 ? (
                <div className="surface-card rounded-[20px] p-8 text-center text-sm text-[#635B5C]">
                  {t('no_gallery_images')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gallery.map((item) => {
                    const safeUrl = sanitizeImageUrl(item.imageUrl);
                    if (!safeUrl) return null;
                    return (
                      <figure
                        key={item.id}
                        className="surface-card rounded-[20px] border border-[#181314]/5 overflow-hidden"
                      >
                        <div className="aspect-[16/10] bg-[#FDE8EA] relative overflow-hidden">
                          <img
                            src={safeUrl}
                            alt={item.caption ?? event.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {!item.active && (
                            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-[#181314]/85 px-2 py-0.5 text-[11px] font-semibold text-white">
                              <EyeOff className="h-3 w-3" />
                              {t('hidden')}
                            </span>
                          )}
                        </div>
                        {item.caption && (
                          <figcaption className="px-4 py-3 text-sm text-[#635B5C]">
                            {item.caption}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })}
                </div>
              )}
            </section>

            <ImageUrlModal
              open={coverModalOpen}
              title={language === 'bn' ? 'ইভেন্টের কভার ছবির লিংক' : 'Event Cover Photo URL'}
              initialUrl={event.coverImageUrl}
              allowRemove
              onClose={() => setCoverModalOpen(false)}
              onSave={async (url) => {
                const res = await updateEventCoverPhoto(event.id, url);
                if (res.ok) {
                  showToast(
                    language === 'bn' ? 'কভার ছবি হালনাগাদ হয়েছে।' : 'Event cover photo updated.',
                    'success',
                  );
                }
                return res;
              }}
            />

            <ImageUrlModal
              open={galleryModalOpen}
              title={language === 'bn' ? 'ইভেন্ট গ্যালারিতে ছবি যোগ করুন' : 'Add Event Gallery Photo URL'}
              showCaption
              onClose={() => setGalleryModalOpen(false)}
              onSave={async (url, caption) => {
                if (!url) return { ok: false, error: t('invalid_input') };
                const res = await addEventMedia(event.id, url, caption);
                if (res.ok) {
                  showToast(
                    language === 'bn' ? 'গ্যালারিতে ছবি যোগ হয়েছে।' : 'Photo added to event gallery.',
                    'success',
                  );
                }
                return res;
              }}
            />

            <EventEditorModal open={editOpen} editing={event} onClose={() => setEditOpen(false)} />
          </>
        )}
      </main>
    </div>
  );
};
