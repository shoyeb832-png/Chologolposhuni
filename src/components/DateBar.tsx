import React, { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { Language } from '../types';

interface DateBarProps {
  lang: Language;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function toBnNumber(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

// Revised Bangla Academy Calendar calculation
function getBanglaDate(date: Date): { day: number; monthBn: string; monthEn: string; year: number } {
  const gYear = date.getFullYear();
  const gMonth = date.getMonth() + 1; // 1-12
  const gDay = date.getDate();

  const isLeap = (gYear % 4 === 0 && gYear % 100 !== 0) || gYear % 400 === 0;

  // Bangla year starts on April 14 (1 Boishakh)
  const startsThisYear = new Date(gYear, 3, 14); // April 14
  const current = new Date(gYear, gMonth - 1, gDay);
  const bYear = current >= startsThisYear ? gYear - 593 : gYear - 594;

  const months = [
    { nameBn: 'বৈশাখ', nameEn: 'Boishakh', days: 31, startMonth: 4, startDay: 14 },
    { nameBn: 'জ্যৈষ্ঠ', nameEn: 'Joishtho', days: 31, startMonth: 5, startDay: 15 },
    { nameBn: 'আষাঢ়', nameEn: 'Asharh', days: 31, startMonth: 6, startDay: 15 },
    { nameBn: 'শ্রাবণ', nameEn: 'Shraban', days: 31, startMonth: 7, startDay: 16 },
    { nameBn: 'ভাদ্র', nameEn: 'Bhadro', days: 31, startMonth: 8, startDay: 16 },
    { nameBn: 'আশ্বিন', nameEn: 'Ashwin', days: 31, startMonth: 9, startDay: 16 },
    { nameBn: 'কার্তিক', nameEn: 'Kartik', days: 30, startMonth: 10, startDay: 17 },
    { nameBn: 'অগ্রহায়ণ', nameEn: 'Agrahayan', days: 30, startMonth: 11, startDay: 16 },
    { nameBn: 'পৌষ', nameEn: 'Poush', days: 30, startMonth: 12, startDay: 16 },
    { nameBn: 'মাঘ', nameEn: 'Magh', days: 30, startMonth: 1, startDay: 15 },
    { nameBn: 'ফাল্গুন', nameEn: 'Falgun', days: isLeap ? 30 : 29, startMonth: 2, startDay: 14 },
    { nameBn: 'চৈত্র', nameEn: 'Chaitra', days: 30, startMonth: 3, startDay: 15 },
  ];

  // Calculate days elapsed since April 14 of the Bangla year's start Gregorian year
  const boishakhStart = new Date(current >= startsThisYear ? gYear : gYear - 1, 3, 14);
  let diffDays = Math.floor((current.getTime() - boishakhStart.getTime()) / (1000 * 60 * 60 * 24));

  for (const m of months) {
    if (diffDays < m.days) {
      return { day: diffDays + 1, monthBn: m.nameBn, monthEn: m.nameEn, year: bYear };
    }
    diffDays -= m.days;
  }

  return { day: 1, monthBn: 'বৈশাখ', monthEn: 'Boishakh', year: bYear + 1 };
}

export const DateBar: React.FC<DateBarProps> = ({ lang }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const bnDate = getBanglaDate(now);
  const gregorianText = now.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeText = now.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const banglaCalendarStr =
    lang === 'bn'
      ? `${toBnNumber(bnDate.day)} ${bnDate.monthBn} ${toBnNumber(bnDate.year)} বঙ্গাব্দ`
      : `${bnDate.day} ${bnDate.monthEn} ${bnDate.year} BS`;

  return (
    <div className="bg-stone-100 dark:bg-[#090D12] border-b border-stone-200 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-stone-900 dark:text-stone-100">
            <Calendar className="w-3.5 h-3.5 text-red-700 dark:text-red-400" />
            <span>{gregorianText}</span>
          </span>
          <span aria-hidden="true" className="text-stone-400">·</span>
          <span>{banglaCalendarStr}</span>
        </div>

        <div className="flex items-center gap-x-2.5 text-stone-600 dark:text-stone-400">
          <span className="inline-flex items-center gap-1 font-mono-tabular">
            <Clock className="w-3.5 h-3.5 text-stone-500" />
            <span>{timeText}</span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-stone-400">·</span>
          <span className="hidden sm:inline font-medium text-stone-700 dark:text-stone-300">
            chologolposhuni.com
          </span>
        </div>
      </div>
    </div>
  );
};
