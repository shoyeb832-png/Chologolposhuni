import React, { useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Language } from '../types';
import { t } from '../i18n';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../firebase';

interface SubscriptionModalProps {
  user: User | null;
  isPremiumUser: boolean;
  lang: Language;
  onClose: () => void;
  onSignIn: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  user,
  isPremiumUser,
  lang,
  onClose,
  onSignIn,
}) => {
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'bkash' | 'rocket'>('bkash');
  const [senderLast4, setSenderLast4] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<string | null>(null);

  const amountBdt = plan === 'monthly' ? 99 : 990;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const cleanTrx = transactionId.trim().replace(/[^a-zA-Z0-9_\-]/g, '');
    const cleanLast4 = senderLast4.trim().replace(/[^0-9]/g, '');
    if (cleanTrx.length < 4 || cleanLast4.length !== 4) return;

    setSubmitting(true);
    const orderId = makeSafeId('sub');
    try {
      await setDoc(doc(db, 'subscriptions', orderId), {
        id: orderId,
        userId: user.uid,
        plan,
        paymentMethod,
        transactionId: cleanTrx.slice(0, 64),
        senderLast4: cleanLast4,
        amountBdt,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmittedOrder(orderId);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `subscriptions/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'premiumTitle')}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#0D1117] border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-red-700 dark:text-red-400" />
            <h2 className="font-editorial font-bold text-lg text-stone-900 dark:text-stone-100">
              {t(lang, 'premiumTitle')}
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

        <div className="p-6 max-h-[82vh] overflow-y-auto space-y-6">
          <p className="text-sm text-stone-600 dark:text-stone-400">{t(lang, 'premiumSubtitle')}</p>

          {isPremiumUser && (
            <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{t(lang, 'adFreeNotice')}</span>
            </div>
          )}

          {/* Plan Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setPlan('monthly')}
              className={`text-left p-4 rounded-xl border transition-colors ${
                plan === 'monthly'
                  ? 'border-red-700 bg-red-50/50 dark:bg-red-950/20'
                  : 'border-stone-200 dark:border-stone-800'
              }`}
            >
              <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                {lang === 'bn' ? 'মাসিক পরিকল্পনা' : 'Monthly Plan'}
              </div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-stone-900 dark:text-stone-100">
                ৳৯৯ <span className="text-xs font-normal text-stone-500">/ {lang === 'bn' ? 'মাস' : 'month'}</span>
              </div>
              <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">
                {lang === 'bn' ? 'সম্পূর্ণ বিজ্ঞাপন-মুক্ত পাঠ + প্রিমিয়াম গল্প' : '100% Ad-Free + All Premium Stories'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPlan('yearly')}
              className={`text-left p-4 rounded-xl border transition-colors ${
                plan === 'yearly'
                  ? 'border-red-700 bg-red-50/50 dark:bg-red-950/20'
                  : 'border-stone-200 dark:border-stone-800'
              }`}
            >
              <div className="text-xs font-medium text-red-700 dark:text-red-400">
                {lang === 'bn' ? 'বার্ষিক পরিকল্পনা (১৭% সাশ্রয়)' : 'Annual Plan (Save 17%)'}
              </div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-stone-900 dark:text-stone-100">
                ৳৯৯০ <span className="text-xs font-normal text-stone-500">/ {lang === 'bn' ? 'বছর' : 'year'}</span>
              </div>
              <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">
                {lang === 'bn' ? 'বিজ্ঞাপন-মুক্ত + অফলাইন লাইব্রেরি + এনক্রিপ্টেড নোট' : 'Ad-Free + Offline Library + Encrypted Notes'}
              </p>
            </button>
          </div>

          {!user ? (
            <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#161B22] flex items-center justify-between gap-4">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                {lang === 'bn' ? 'সাবস্ক্রিপশন নিতে আগে Google দিয়ে লগইন করুন।' : 'Sign in with Google to continue checkout.'}
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 text-xs font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 whitespace-nowrap"
              >
                {t(lang, 'login')}
              </button>
            </div>
          ) : submittedOrder ? (
            <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-900 dark:text-emerald-200 space-y-2">
              <p className="font-semibold">
                {lang === 'bn' ? 'পেমেন্ট তথ্য সফলভাবে জমা হয়েছে!' : 'Payment submitted for verification!'}
              </p>
              <p className="text-xs font-mono-tabular">Order ID: {submittedOrder}</p>
              <p className="text-xs">
                {lang === 'bn'
                  ? 'অ্যাডমিন ট্রানজেকশন আইডি যাচাই করার সাথে সাথে আপনার প্রিমিয়াম অ্যাকাউন্ট স্বয়ংক্রিয়ভাবে সক্রিয় হবে।'
                  : 'Your Ad-Free Premium access activates immediately once admin verifies the Transaction ID.'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleCheckout} className="space-y-4 border-t border-stone-200 dark:border-stone-800 pt-5">
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-2">
                  {lang === 'bn' ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Payment Method'}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bkash')}
                    className={`py-2.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                      paymentMethod === 'bkash'
                        ? 'border-pink-600 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300'
                        : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    bKash (বিকাশ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('rocket')}
                    className={`py-2.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                      paymentMethod === 'rocket'
                        ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300'
                        : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    Rocket (রকেট)
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-stone-50 dark:bg-[#161B22] border border-stone-200 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300 space-y-1">
                <p className="font-semibold">
                  {paymentMethod === 'bkash' ? 'bKash Send Money / Payment:' : 'Rocket Send Money / Payment:'}{' '}
                  <span className="font-mono-tabular text-red-700 dark:text-red-400">01700-000000</span>
                </p>
                <p>
                  {lang === 'bn'
                    ? `উপরের নম্বরে ৳${amountBdt} পাঠিয়ে আপনার নম্বরের শেষ ৪ ডিজিট ও Transaction ID নিচে দিন।`
                    : `Send ৳${amountBdt} to the merchant number above and enter your last 4 digits + Transaction ID.`}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'প্রেরক নম্বরের শেষ ৪ ডিজিট *' : 'Sender Number Last 4 Digits *'}
                  </label>
                  <input
                    type="text"
                    required
                    pattern="[0-9]{4}"
                    maxLength={4}
                    placeholder="1234"
                    value={senderLast4}
                    onChange={(e) => setSenderLast4(e.target.value)}
                    className="w-full font-mono-tabular rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {lang === 'bn' ? 'Transaction ID (TrxID) *' : 'Transaction ID *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={64}
                    placeholder="BKA8X92Q1"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full font-mono-tabular rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161B22] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-medium bg-red-700 text-white rounded-lg hover:bg-red-800 disabled:opacity-50"
                >
                  {submitting
                    ? '...'
                    : lang === 'bn'
                      ? `৳${amountBdt} পেমেন্ট নিশ্চিত করুন`
                      : `Confirm ৳${amountBdt} Payment`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
