import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Presentation,
  Video,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ArrowUpRight,
  Copy,
  ShieldCheck,
  Droplet,
  Users,
  HeartPulse,
  Smartphone,
  Sparkles,
  Crown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import type { ScreenRoute } from '../types/models';

type GuideTab = 'testing' | 'presentation' | 'video';

interface TestStep {
  id: string;
  phaseBn: string;
  phaseEn: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  route?: ScreenRoute;
}

const STORAGE_KEY = 'rb_testing_checklist_v1';

const TEST_STEPS: TestStep[] = [
  {
    id: 'login_access',
    phaseBn: 'ধাপ ১ · প্রবেশাধিকার',
    phaseEn: 'Step 1 · Access',
    titleBn: 'গুগল লগইন ও অ্যাডমিন অনুমোদন যাচাই করুন',
    titleEn: 'Verify Google sign-in & admin approval flow',
    descBn:
      'নতুন ব্যবহারকারী গুগল দিয়ে লগইন করে ছোট একটি আবেদন ফর্ম পূরণ করবেন। অ্যাডমিন অ্যাপ থেকেই সহজে আবেদনটি অনুমোদন করে দিতে পারবেন।',
    descEn:
      'New users sign in with Google and fill in a short request form. The admin approves requests directly inside the app.',
    route: { name: 'pending_registrations' },
  },
  {
    id: 'profile_safety',
    phaseBn: 'ধাপ ২ · প্রোফাইল নিরাপত্তা',
    phaseEn: 'Step 2 · Profile Safety',
    titleBn: 'নিজের প্রোফাইল আপডেট ও অপ্রয়োজনীয় তথ্য ব্লক পরীক্ষা করুন',
    titleEn: 'Test own profile edit & unwanted info blocking',
    descBn:
      'প্রোফাইল থেকে নিজের নাম, ইমেইল, রক্তের গ্রুপ, পেশা, ঠিকানা ও ভাষা পরিবর্তন করে সেভ করুন। ভুল বা অপ্রয়োজনীয় কিছু দিলে অ্যাপ নিজেই সতর্কবার্তা দেখাবে।',
    descEn:
      'Update your name, email, blood group, profession, address, and language. The app warns you if anything looks incomplete or invalid.',
    route: { name: 'tabs', tab: 'profile' },
  },
  {
    id: 'committee_roster',
    phaseBn: 'ধাপ ৩ · কমিটি ও সদস্য',
    phaseEn: 'Step 3 · Committee',
    titleBn: 'বর্তমান ও পূর্ববর্তী কমিটি এবং সদস্য ডিরেক্টরি দেখুন',
    titleEn: 'Check Committee roster & Member Directory',
    descBn:
      'কমিটি পেজে ২০২৫–২০২৭ রোস্টার, গ্যালারি এবং সদস্য ডিরেক্টরি সঠিকভাবে দেখা যাচ্ছে কি না যাচাই করুন।',
    descEn:
      'Confirm the 2025–2027 committee roster, gallery, and member directory load properly.',
    route: { name: 'tabs', tab: 'committee' },
  },
  {
    id: 'donor_search',
    phaseBn: 'ধাপ ৪ · রক্তদাতা খোঁজা',
    phaseEn: 'Step 4 · Donors',
    titleBn: 'গ্রুপ ফিল্টার, সার্চ ও সরাসরি কল বাটন টেস্ট করুন',
    titleEn: 'Test blood group filter, search & direct call',
    descBn:
      'যেকোনো রক্তের গ্রুপ (যেমন B+, O+) সিলেক্ট করে রক্তদাতা খুঁজুন। ফোন নম্বর কপি ও সরাসরি কল বাটন কাজ করছে কি না দেখুন।',
    descEn:
      'Filter donors by blood group, search by name/phone, and verify copy-phone and direct call actions.',
    route: { name: 'tabs', tab: 'donors' },
  },
  {
    id: 'blood_request',
    phaseBn: 'ধাপ ৫ · জরুরি রক্তের অনুরোধ',
    phaseEn: 'Step 5 · Requests',
    titleBn: 'নতুন জরুরি রক্তের অনুরোধ তৈরি ও স্ট্যাটাস আপডেট',
    titleEn: 'Create emergency request & mark fulfilled/cancelled',
    descBn:
      'একটি টেস্ট রক্তের অনুরোধ তৈরি করুন। দায়িত্বপ্রাপ্ত সদস্য/অ্যাডমিন সেটি “সম্পন্ন” বা “বাতিল” করতে পারছেন কি না যাচাই করুন।',
    descEn:
      'Submit a test blood request and confirm authorized roles can mark it fulfilled or cancelled.',
    route: { name: 'tabs', tab: 'requests' },
  },
  {
    id: 'notices_events',
    phaseBn: 'ধাপ ৬ · নোটিশ ও ইভেন্ট',
    phaseEn: 'Step 6 · Updates',
    titleBn: 'নোটিশ বোর্ড ও ইভেন্টের ছবি দেখুন',
    titleEn: 'Browse notices & events',
    descBn:
      'সংগঠনের নোটিশ ও ইভেন্টের তালিকা খুলে পড়ুন এবং নতুন ঘোষণা ও ছবি ঠিকমতো দেখা যাচ্ছে কি না যাচাই করুন।',
    descEn:
      'Read notices and upcoming events, and check that new updates and photos appear cleanly.',
    route: { name: 'events' },
  },
  {
    id: 'language_switch',
    phaseBn: 'ধাপ ৭ · ভাষা পরিবর্তন',
    phaseEn: 'Step 7 · Language',
    titleBn: 'বাংলা ও ইংরেজি ভাষা বদলে দেখুন',
    titleEn: 'Switch between Bangla & English',
    descBn:
      'প্রোফাইল বা উপরের বাটন থেকে বাংলা ও ইংরেজি ভাষা পরিবর্তন করে সব পেজের লেখা পরিষ্কারভাবে দেখা যাচ্ছে কি না যাচাই করুন।',
    descEn:
      'Switch between Bangla and English and confirm screens read clearly in both languages.',
    route: { name: 'tabs', tab: 'profile' },
  },
  {
    id: 'pwa_phone',
    phaseBn: 'ধাপ ৮ · ফোনে সেভ করা',
    phaseEn: 'Step 8 · Save on Phone',
    titleBn: 'ফোনের হোম স্ক্রিনে অ্যাপটি যুক্ত করুন',
    titleEn: 'Save the app to your home screen',
    descBn:
      'প্রোফাইল পেজ থেকে “অ্যাপ ইনস্টল করুন” বা ব্রাউজারের “Add to Home screen” দিয়ে ফোনে সেভ করে চালিয়ে দেখুন।',
    descEn:
      'Use “Install App” in Profile or your browser’s “Add to Home screen” option to open it like a phone app.',
    route: { name: 'tabs', tab: 'profile' },
  },
];

interface SlideItem {
  id: string;
  badgeBn: string;
  badgeEn: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  pointsBn: string[];
  pointsEn: string[];
  icon: React.ReactNode;
}

const SLIDES: SlideItem[] = [
  {
    id: 'intro',
    badgeBn: 'স্লাইড ১ / ৭',
    badgeEn: 'Slide 1 / 7',
    titleBn: 'রক্তের বাঁধন ঘাটাইল',
    titleEn: 'Rokter Badhon Ghatail',
    subtitleBn: 'জরুরি মুহূর্তে ঘাটাইলের রক্তদাতা, কমিটি ও রোগীদের একত্র করার সহজ মাধ্যম',
    subtitleEn: 'A simple way to connect Ghatail donors, committee members, and patients in urgent need',
    pointsBn: [
      'এক ট্যাপেই রক্তদাতা খুঁজুন ও সরাসরি কল করুন',
      'জরুরি রক্তের অনুরোধ পোস্ট করুন ও সহজে সমন্বয় করুন',
      'বাংলা ও ইংরেজি — দুই ভাষাতেই স্বাচ্ছন্দ্যে ব্যবহার করুন',
    ],
    pointsEn: [
      'Find donors by blood group and call directly in one tap',
      'Post urgent blood requests and coordinate smoothly',
      'Use comfortably in both Bangla and English',
    ],
    icon: <Droplet className="w-8 h-8 text-white" />,
  },
  {
    id: 'onboarding',
    badgeBn: 'স্লাইড ২ / ৭',
    badgeEn: 'Slide 2 / 7',
    titleBn: 'কীভাবে অ্যাপে যুক্ত হবেন',
    titleEn: 'How to Join the App',
    subtitleBn: 'সবার ফোন নম্বর নিরাপদ রাখতে শুধুমাত্র অনুমোদিত সদস্যরাই ভেতরে প্রবেশ করতে পারেন',
    subtitleEn: 'Phone numbers stay private — only approved people can view donor contacts',
    pointsBn: [
      'আপনার গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করে সংক্ষিপ্ত আবেদন জমা দিন',
      'অ্যাডমিন আবেদন যাচাই করে অনুমোদন দেবেন',
      'সাধারণ মানুষ ও কমিটির সদস্য — সবার জন্যই আলাদা সহজ প্রবেশাধিকার রয়েছে',
    ],
    pointsEn: [
      'Sign in with Google and submit a quick join request',
      'The admin reviews and approves your access directly',
      'Both general community members and committee members can join easily',
    ],
    icon: <ShieldCheck className="w-8 h-8 text-white" />,
  },
  {
    id: 'donors',
    badgeBn: 'স্লাইড ৩ / ৭',
    badgeEn: 'Slide 3 / 7',
    titleBn: 'রক্তদাতা খোঁজা ও জরুরি অনুরোধ',
    titleEn: 'Finding Donors & Urgent Requests',
    subtitleBn: 'সঠিক সময়ে সঠিক রক্তের গ্রুপ খুঁজে জীবন বাঁচাতে সাহায্য করুন',
    subtitleEn: 'Save precious minutes when a patient urgently needs blood',
    pointsBn: [
      'A+, A-, B+, B-, AB+, AB-, O+, O- অনুযায়ী দ্রুত রক্তদাতা খুঁজুন',
      'রক্তদাতার এলাকা ও সর্বশেষ রক্তদানের তারিখ দেখে নিন',
      'জরুরি অনুরোধ পোস্ট করুন এবং রক্ত পাওয়া গেলে “সম্পন্ন” চিহ্নিত করুন',
    ],
    pointsEn: [
      'Filter quickly across all 8 blood groups',
      'See donor area and last recorded donation date',
      'Post urgent requests and mark them fulfilled once arranged',
    ],
    icon: <HeartPulse className="w-8 h-8 text-white" />,
  },
  {
    id: 'committee',
    badgeBn: 'স্লাইড ৪ / ৭',
    badgeEn: 'Slide 4 / 7',
    titleBn: 'কমিটি ও সদস্য তালিকা',
    titleEn: 'Committee & Member Directory',
    subtitleBn: '২০২৫–২০২৭ বর্তমান কমিটি এবং পূর্ববর্তী কমিটির সম্পূর্ণ পরিচিতি',
    subtitleEn: 'See the full 2025–2027 committee and past committee archive in one place',
    pointsBn: [
      'অফিসিয়াল ক্রম অনুযায়ী কমিটির সব সদস্য ও পদবি সাজানো রয়েছে',
      'প্রয়োজনে সরাসরি কল বা নম্বর কপি করে যোগাযোগ করা যায়',
      'সদস্য ডিরেক্টরি থেকে যেকোনো সদস্যকে নাম দিয়ে সহজেই খুঁজে নিন',
    ],
    pointsEn: [
      'Full 2025–2027 committee listed in official serial order',
      'Call or copy phone numbers right from each member card',
      'Search the member directory anytime by name or phone',
    ],
    icon: <Crown className="w-8 h-8 text-white" />,
  },
  {
    id: 'profile_security',
    badgeBn: 'স্লাইড ৫ / ৭',
    badgeEn: 'Slide 5 / 7',
    titleBn: 'নিজের প্রোফাইল আপডেট করা',
    titleEn: 'Updating Your Profile',
    subtitleBn: 'যেকোনো সদস্য নিজেই নিজের তথ্য সবসময় হালনাগাদ রাখতে পারবেন',
    subtitleEn: 'Every member can keep their own contact details up to date anytime',
    pointsBn: [
      'প্রোফাইল থেকে নাম, ইমেইল, রক্তের গ্রুপ, পেশা ও ঠিকানা বদলান',
      'ভুল বা অপ্রয়োজনীয় তথ্য দিলে অ্যাপ স্বয়ংক্রিয়ভাবে তা আটকে দেয়',
      'নিরাপত্তার জন্য ফোন নম্বর ও দায়িত্ব শুধুমাত্র অ্যাডমিন পরিবর্তন করতে পারেন',
    ],
    pointsEn: [
      'Update your name, email, blood group, profession, and address anytime',
      'Invalid or unwanted entries are stopped automatically to keep records clean',
      'Phone numbers and committee roles stay protected with the admin',
    ],
    icon: <Users className="w-8 h-8 text-white" />,
  },
  {
    id: 'media_admin',
    badgeBn: 'স্লাইড ৬ / ৭',
    badgeEn: 'Slide 6 / 7',
    titleBn: 'নোটিশ, ইভেন্ট ও কার্যক্রম',
    titleEn: 'Notices, Events & Activities',
    subtitleBn: 'সংগঠনের সব জরুরি ঘোষণা ও রক্তদান কর্মসূচির খবর এক জায়গায়',
    subtitleEn: 'Keep up with every announcement, blood camp, and community event',
    pointsBn: [
      'জরুরি নোটিশ ও ক্যাম্পেইনের খবর সাথে সাথেই দেখতে পাবেন',
      'বিগত ও আসন্ন ইভেন্টের ছবি এবং বিস্তারিত তথ্য একসাথে সাজানো',
      'রক্তদানের পর নতুন তারিখ ও মোট দানের সংখ্যা সহজেই আপডেট হয়',
    ],
    pointsEn: [
      'See important notices and upcoming blood donation camps right away',
      'Browse photos and details of past and upcoming community events',
      'Track donor history and total donations smoothly',
    ],
    icon: <Sparkles className="w-8 h-8 text-white" />,
  },
  {
    id: 'install',
    badgeBn: 'স্লাইড ৭ / ৭',
    badgeEn: 'Slide 7 / 7',
    titleBn: 'ফোনে সেভ করে ব্যবহার করুন',
    titleEn: 'Save to Your Phone & Get Started',
    subtitleBn: 'যেকোনো অ্যান্ড্রয়েড ফোনের হোম স্ক্রিনে অ্যাপের মতো রেখে ব্যবহার করুন',
    subtitleEn: 'Keep it on your phone home screen for one-tap access in emergencies',
    pointsBn: [
      'প্রোফাইল পেজ থেকে “অ্যাপ ইনস্টল করুন” বাটনে ট্যাপ করুন',
      'হোম স্ক্রিন থেকেই মুহূর্তে রক্তদাতা খুঁজুন ও অনুরোধ দেখুন',
      'যেকোনো সময় বাংলা বা ইংরেজি ভাষা বেছে নিন',
    ],
    pointsEn: [
      'Tap “Install App” inside Profile or “Add to Home screen” in your browser',
      'Open straight from your home screen whenever someone needs blood',
      'Switch between Bangla and English anytime',
    ],
    icon: <Smartphone className="w-8 h-8 text-white" />,
  },
];

interface VideoScene {
  time: string;
  screenBn: string;
  screenEn: string;
  voiceBn: string;
  voiceEn: string;
}

const VIDEO_SCENES: VideoScene[] = [
  {
    time: '0:00 – 0:12',
    screenBn: 'লগইন পেজ ও গুগল সাইন ইন',
    screenEn: 'Login screen & Google Sign-In',
    voiceBn:
      '“আসসালামু আলাইকুম! এটি রক্তের বাঁধন ঘাটাইল-এর অফিসিয়াল অ্যাপ। নিরাপদভাবে যুক্ত হতে আপনার গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন।”',
    voiceEn:
      '“Welcome to Rokter Badhon Ghatail — our official app. Sign in with your Google account to get started.”',
  },
  {
    time: '0:12 – 0:26',
    screenBn: 'হোম পেজ: মোট রক্তদাতা, সদস্য ও জরুরি অনুরোধ',
    screenEn: 'Home page: donors, members & urgent requests',
    voiceBn:
      '“হোম পেজেই এক নজরে মোট রক্তদাতা, সদস্য, জরুরি অনুরোধ এবং প্রতিটি রক্তের গ্রুপের সংখ্যা দেখতে পাবেন।”',
    voiceEn:
      '“On the Home page, you immediately see donor counts, members, urgent requests, and every blood group at a glance.”',
  },
  {
    time: '0:26 – 0:42',
    screenBn: 'রক্তদাতা ট্যাব: গ্রুপ বেছে নেওয়া ও সরাসরি কল',
    screenEn: 'Donors tab: pick a blood group & call',
    voiceBn:
      '“যেকোনো রক্তের গ্রুপ ট্যাপ করলেই রক্তদাতাদের তালিকা চলে আসে। এখান থেকেই এক ট্যাপে নম্বর কপি বা সরাসরি কল করতে পারবেন।”',
    voiceEn:
      '“Tap any blood group to see active donors, copy their phone number, or call them right away.”',
  },
  {
    time: '0:42 – 0:56',
    screenBn: 'জরুরি রক্তের অনুরোধ পোস্ট ও সম্পন্ন করা',
    screenEn: 'Post an urgent request & mark fulfilled',
    voiceBn:
      '“জরুরি রক্তের প্রয়োজনে প্লাস বাটনে ট্যাপ করে রোগীর তথ্য ও হাসপাতাল লিখুন। রক্ত ব্যবস্থা হলে ‘সম্পন্ন’ হিসেবে আপডেট করা যাবে।”',
    voiceEn:
      '“Post an urgent request in seconds with hospital and contact details, then mark it fulfilled once blood is arranged.”',
  },
  {
    time: '0:56 – 1:10',
    screenBn: 'কমিটি পেজ: বর্তমান ও পূর্ববর্তী কমিটির সদস্যরা',
    screenEn: 'Committee page: current & past committees',
    voiceBn:
      '“কমিটি পেজে বর্তমান ২০২৫–২০২৭ এবং পূর্ববর্তী কমিটির সব সদস্য, পদবি ও ছবি একসাথে সাজানো রয়েছে।”',
    voiceEn:
      '“Browse the current 2025–2027 committee and past committees along with photos and direct call options.”',
  },
  {
    time: '1:10 – 1:22',
    screenBn: 'প্রোফাইল পেজ: নিজের তথ্য ও ভাষা পরিবর্তন',
    screenEn: 'Profile page: update details & language',
    voiceBn:
      '“প্রোফাইল থেকে যেকোনো সময় নিজের তথ্য ও বাংলা/ইংরেজি ভাষা পরিবর্তন করে নিতে পারবেন।”',
    voiceEn:
      '“Update your personal details and switch between Bangla and English anytime from your Profile.”',
  },
  {
    time: '1:22 – 1:30',
    screenBn: 'প্রোফাইল → “অ্যাপ ইনস্টল করুন” বাটন',
    screenEn: 'Profile → “Install App” button',
    voiceBn:
      '“প্রোফাইল থেকে অ্যাপটি ফোনে সেভ করে নিন — রক্তের বাঁধন ঘাটাইল, মানবতার সেবায়।”',
    voiceEn:
      '“Save the app to your phone home screen from Profile. Rokter Badhon Ghatail — united for humanity.”',
  },
];

export const UserGuideView: React.FC<{ initialTab?: GuideTab }> = ({ initialTab = 'testing' }) => {
  const { language, navigate, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<GuideTab>(initialTab);
  const [slideIndex, setSlideIndex] = useState(0);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedIds]);

  const progressPct = useMemo(
    () => Math.round((checkedIds.length / TEST_STEPS.length) * 100),
    [checkedIds],
  );

  const toggleStep = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const resetChecklist = () => {
    setCheckedIds([]);
    showToast(
      language === 'bn' ? 'টেস্টিং চেকলিস্ট রিসেট হয়েছে।' : 'Testing checklist reset.',
      'info',
    );
  };

  const copyVideoScript = () => {
    const text = VIDEO_SCENES.map(
      (s, idx) =>
        `${idx + 1}. [${s.time}] ${language === 'bn' ? s.screenBn : s.screenEn}\n${language === 'bn' ? s.voiceBn : s.voiceEn}`,
    ).join('\n\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast(
      language === 'bn' ? 'ভিডিও স্ক্রিপ্ট কপি হয়েছে।' : 'Video script copied to clipboard.',
      'success',
    );
  };

  const currentSlide = SLIDES[slideIndex];

  return (
    <div className="flex flex-col min-h-full bg-[#F7F4F3]">
      <PageHeader
        title={
          language === 'bn' ? 'টেস্টিং গাইড ও প্রেজেন্টেশন' : 'Testing Guide & Presentation'
        }
        showBack
      />

      {/* Ordered Tabs: Testing FIRST, then Presentation, then Video Script */}
      <div className="bg-white border-b border-[#181314]/8 px-4 lg:px-8 pt-3 pb-3">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-2">
          <TabButton
            active={activeTab === 'testing'}
            onClick={() => setActiveTab('testing')}
            icon={<ClipboardCheck className="w-4 h-4 shrink-0" />}
            label={language === 'bn' ? '১. টেস্টিং' : '1. Testing'}
          />
          <TabButton
            active={activeTab === 'presentation'}
            onClick={() => setActiveTab('presentation')}
            icon={<Presentation className="w-4 h-4 shrink-0" />}
            label={language === 'bn' ? '২. প্রেজেন্টেশন' : '2. Slides'}
          />
          <TabButton
            active={activeTab === 'video'}
            onClick={() => setActiveTab('video')}
            icon={<Video className="w-4 h-4 shrink-0" />}
            label={language === 'bn' ? '৩. ভিডিও স্ক্রিপ্ট' : '3. Video'}
          />
        </div>
      </div>

      <main className="w-full max-w-4xl mx-auto px-4 lg:px-8 py-5 pb-24 space-y-5">
        {activeTab === 'testing' && (
          <div className="space-y-4 animate-fade-up">
            <div className="surface-card rounded-[22px] border border-[#181314]/6 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#181314]">
                    {language === 'bn' ? 'ব্যবহারকারী টেস্টিং চেকলিস্ট' : 'User Testing Checklist'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#635B5C] mt-0.5">
                    {language === 'bn'
                      ? 'প্রথমে নিচের প্রতিটি ধাপ ফোনে যাচাই করুন, তারপর “প্রেজেন্টেশন” ট্যাবে গিয়ে সদস্যদের সামনে দেখান।'
                      : 'Complete each test step first, then switch to Presentation to walk users through the app.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetChecklist}
                  className="h-9 px-3 rounded-xl text-xs font-semibold text-[#635B5C] hover:text-[#C81E2B] hover:bg-[#FDE8EA] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'রিসেট' : 'Reset'}</span>
                </button>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#C81E2B]">
                    {checkedIds.length} / {TEST_STEPS.length}{' '}
                    {language === 'bn' ? 'ধাপ সম্পন্ন' : 'completed'}
                  </span>
                  <span className="tabular-nums text-[#181314]">{progressPct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F7F4F3] overflow-hidden">
                  <div
                    className="h-full rounded-full crimson-hero-bg transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {TEST_STEPS.map((step) => {
                const done = checkedIds.includes(step.id);
                return (
                  <article
                    key={step.id}
                    className={`surface-card rounded-[20px] border p-4 transition-all ${
                      done ? 'border-[#15803D]/35 bg-[#F2FDF6]/60' : 'border-[#181314]/6'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStep(step.id)}
                        aria-label={language === 'bn' ? 'সম্পন্ন চিহ্নিত করুন' : 'Toggle step'}
                        className="mt-0.5 shrink-0 cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="w-6 h-6 text-[#15803D]" />
                        ) : (
                          <Circle className="w-6 h-6 text-[#BDBDBD] hover:text-[#C81E2B]" />
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-bold text-[#C81E2B] tracking-tight">
                          {language === 'bn' ? step.phaseBn : step.phaseEn}
                        </p>
                        <h3
                          className={`text-[15px] font-bold mt-0.5 ${
                            done ? 'text-[#15803D] line-through' : 'text-[#181314]'
                          }`}
                        >
                          {language === 'bn' ? step.titleBn : step.titleEn}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#635B5C] mt-1 leading-relaxed">
                          {language === 'bn' ? step.descBn : step.descEn}
                        </p>
                      </div>
                      {step.route && (
                        <button
                          type="button"
                          onClick={() => navigate(step.route!)}
                          className="h-9 px-3 rounded-xl bg-[#FDE8EA] hover:bg-[#C81E2B] text-[#C81E2B] hover:text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                        >
                          <span>{language === 'bn' ? 'খুলুন' : 'Open'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setActiveTab('presentation')}
                className="h-11 px-5 rounded-xl crimson-hero-bg text-white text-sm font-bold inline-flex items-center gap-2 shadow-md cursor-pointer"
              >
                <span>
                  {language === 'bn' ? 'পরবর্তী: প্রেজেন্টেশন দেখুন' : 'Next: View Presentation'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'presentation' && (
          <div className="space-y-4 animate-fade-up">
            <div className="rounded-[26px] overflow-hidden shadow-[0_20px_44px_-18px_rgba(117,14,23,0.45)] border border-[#C81E2B]/15 bg-white">
              <div className="crimson-hero-bg text-white p-6 sm:p-8 relative overflow-hidden">
                <div className="flex items-start justify-between gap-4 relative z-10">
                  <div className="space-y-2 max-w-2xl">
                    <span className="inline-block text-xs font-bold bg-white/18 px-3 py-1 rounded-full">
                      {language === 'bn' ? currentSlide.badgeBn : currentSlide.badgeEn}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                      {language === 'bn' ? currentSlide.titleBn : currentSlide.titleEn}
                    </h2>
                    <p className="text-sm sm:text-base text-white/88 leading-relaxed">
                      {language === 'bn' ? currentSlide.subtitleBn : currentSlide.subtitleEn}
                    </p>
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-white/18 border border-white/25 flex items-center justify-center shrink-0 hidden sm:flex">
                    {currentSlide.icon}
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-3.5">
                {(language === 'bn' ? currentSlide.pointsBn : currentSlide.pointsEn).map(
                  (point, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F7F4F3] border border-[#181314]/5"
                    >
                      <span className="w-6 h-6 rounded-full crimson-hero-bg text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <p className="text-sm sm:text-[15px] text-[#181314] font-medium leading-relaxed">
                        {point}
                      </p>
                    </div>
                  ),
                )}
              </div>

              <div className="px-6 sm:px-8 pb-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
                  className="h-10 px-4 rounded-xl border border-[#181314]/15 text-sm font-bold text-[#181314] hover:bg-[#F7F4F3] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{language === 'bn' ? 'আগে' : 'Prev'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`${idx + 1}`}
                      onClick={() => setSlideIndex(idx)}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        idx === slideIndex ? 'w-7 bg-[#C81E2B]' : 'w-2.5 bg-[#D8D1D0]'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={slideIndex === SLIDES.length - 1}
                  onClick={() => setSlideIndex((prev) => Math.min(SLIDES.length - 1, prev + 1))}
                  className="h-10 px-4 rounded-xl crimson-hero-bg text-white text-sm font-bold disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{language === 'bn' ? 'পরে' : 'Next'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'video' && (
          <div className="space-y-4 animate-fade-up">
            <div className="surface-card rounded-[22px] border border-[#181314]/6 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-xl">
                <h2 className="text-lg font-extrabold text-[#181314]">
                  {language === 'bn'
                    ? '৯০ সেকেন্ডের ডেমো ভিডিও স্টোরিবোর্ড ও স্ক্রিপ্ট'
                    : '90-Second Demo Video Storyboard & Script'}
                </h2>
                <p className="text-xs sm:text-sm text-[#635B5C] mt-1">
                  {language === 'bn'
                    ? 'আপনার ফোনের স্ক্রিন রেকর্ডার চালু করে নিচের ৭টি দৃশ্য অনুযায়ী সহজেই ৯০ সেকেন্ডের একটি পরিচিতি ভিডিও রেকর্ড করে সদস্যদের শেয়ার করতে পারবেন।'
                    : 'Turn on your phone screen recorder and follow these 7 short scenes to record a clear 90-second walkthrough for members.'}
                </p>
              </div>
              <button
                type="button"
                onClick={copyVideoScript}
                className="h-10 px-4 rounded-xl crimson-hero-bg text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'স্ক্রিপ্ট কপি করুন' : 'Copy Script'}</span>
              </button>
            </div>

            <div className="space-y-3">
              {VIDEO_SCENES.map((scene, idx) => (
                <article
                  key={scene.time}
                  className="surface-card rounded-[20px] border border-[#181314]/6 p-4 flex items-start gap-3.5"
                >
                  <div className="px-2.5 py-1.5 rounded-xl bg-[#FDE8EA] text-[#8F111B] text-[11px] font-extrabold font-mono whitespace-nowrap shrink-0">
                    {scene.time}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-sm font-bold text-[#181314]">
                      {idx + 1}. {language === 'bn' ? scene.screenBn : scene.screenEn}
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#635B5C] leading-relaxed italic">
                      {language === 'bn' ? scene.voiceBn : scene.voiceEn}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const TabButton: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}> = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`h-10 px-2.5 sm:px-3.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer truncate ${
      active
        ? 'crimson-hero-bg text-white shadow-sm'
        : 'bg-[#F7F4F3] text-[#635B5C] hover:text-[#181314]'
    }`}
  >
    {icon}
    <span className="truncate">{label}</span>
  </button>
);
