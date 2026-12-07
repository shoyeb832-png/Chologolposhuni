import React, { useState } from 'react';
import { Bell, BellRing, X } from 'lucide-react';
import { Language, NotificationItem, Story } from '../types';
import { t } from '../i18n';

interface NotificationsModalProps {
  notifications: NotificationItem[];
  stories: Story[];
  lang: Language;
  onClose: () => void;
  onOpenStory: (story: Story) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  notifications,
  stories,
  lang,
  onClose,
  onOpenStory,
}) => {
  const [permState, setPermState] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const requestPush = async () => {
    if (typeof Notification === 'undefined') return;
    const res = await Notification.requestPermission();
    setPermState(res);
    if (res === 'granted') {
      new Notification('চলো গল্প শুনি (chologolposhuni.com)', {
        body:
          lang === 'bn'
            ? 'নতুন গল্প ও লাইভ সম্প্রচারের নোটিফিকেশন চালু হয়েছে!'
            : 'Story and live broadcast notifications are now active!',
        icon: '/pwa-192x192.png',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'notificationsTitle')}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-red-700 dark:text-red-400" />
            <h2 className="font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
              {t(lang, 'notificationsTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="p-3.5 rounded-lg bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
            <div className="text-xs text-stone-600 dark:text-stone-400">
              {permState === 'granted'
                ? lang === 'bn'
                  ? 'পুশ নোটিফিকেশন সক্রিয় রয়েছে।'
                  : 'Browser push alerts are enabled.'
                : lang === 'bn'
                  ? 'নতুন গল্প প্রকাশের সাথে সাথে অ্যালার্ট পান।'
                  : 'Receive real-time alerts when new stories publish.'}
            </div>
            {permState !== 'granted' && permState !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void requestPush()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 whitespace-nowrap"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{t(lang, 'enablePush')}</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {notifications.map((n) => {
              const linkedStory = n.storyId ? stories.find((s) => s.id === n.storyId) : undefined;
              return (
                <div
                  key={n.id}
                  className="p-3.5 rounded-lg border border-stone-200 dark:border-stone-800"
                >
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                    <span className="uppercase font-medium text-red-700 dark:text-red-400">
                      {n.type.replace('_', ' ')}
                    </span>
                    <span className="font-mono-tabular">
                      {new Date(n.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US')}
                    </span>
                  </div>
                  <h4 className="mt-1 font-editorial font-semibold text-sm text-stone-900 dark:text-stone-100">
                    {lang === 'bn' ? n.titleBn : n.titleEn}
                  </h4>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                    {lang === 'bn' ? n.messageBn : n.messageEn}
                  </p>
                  {linkedStory && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStory(linkedStory);
                      }}
                      className="mt-2 text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                    >
                      {t(lang, 'readMore')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
