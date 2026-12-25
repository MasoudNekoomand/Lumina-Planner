import type { Lang } from '../types';

/**
 * Centralised bilingual dictionary.
 * Add a new key to the English dictionary first — TypeScript then requires the
 * matching Persian entry, so the two languages can never drift apart.
 */
const en = {
  'brand.name': 'Lumina',
  'brand.tagline': 'Weekly Planner',
  'brand.home': 'Lumina — Weekly Planner home',

  'lang.group': 'Language',
  'lang.fa': 'فارسی',
  'lang.en': 'English',
  'lang.toFa': 'Switch to Persian',
  'lang.toEn': 'Switch to English',

  'theme.group': 'Appearance',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.system': 'System',
  'theme.lightTip': 'Light mode',
  'theme.darkTip': 'Dark mode',
  'theme.systemTip': 'Follow system appearance',

  'export.button': 'Export PDF',
  'export.busy': 'Preparing PDF…',
  'export.tip': 'Download your week as a print-ready A4 planner',
  'export.success': 'Your weekly planner PDF is ready.',
  'export.error': 'Something went wrong while creating the PDF. Please try again.',

  'thisWeek': 'This week',
  'hero.title': 'Shape your week with clarity.',
  'hero.subtitle':
    'Give every priority a place, protect your focus, and see your whole week at a glance.',
  'hero.eyebrow': 'Weekly overview',

  'stat.hours': 'Scheduled time',
  'stat.hoursUnit': 'h',
  'stat.tasks': 'Planned tasks',
  'stat.tasksSub': 'on your schedule',
  'stat.busiest': 'Busiest day',
  'stat.busiestEmpty': 'Nothing planned yet',

  'panel.title': 'Weekly schedule',
  'panel.hint': 'Click any open slot to block time for what matters.',
  'panel.newTask': 'New task',
  'panel.today': 'Today',
  'panel.todayTip': 'Jump to today and the current time',
  'panel.start': 'Start of day',
  'panel.startTip': 'Scroll back to 00:00',
  'panel.clear': 'Clear week',
  'panel.clearTip': 'Remove every task from this week',
  'panel.timeColumn': 'Time',
  'panel.now': 'Now',
  'panel.todayBadge': 'Today',
  'panel.precision': '15-minute precision · Overlaps are automatically prevented',
  'panel.localTime': 'Local time',
  'panel.scrollHint': 'Scroll horizontally to explore all 24 hours',
  'panel.gridLabel': 'Weekly timetable, 24 hours by 7 days',

  'empty.title': 'Your week is a blank canvas',
  'empty.body': 'Click any open slot in the timetable, or add your first task here.',
  'empty.cta': 'Plan your first task',

  'grid.addTaskAria': 'Add a task on {day} at {time}',
  'grid.editTaskAria': 'Edit task {title}, {day}, {time}',

  'task.duration': 'Duration',
  'task.optional': 'Optional',
  'task.editHint': 'Click to edit',
  'task.noDescription': 'No description added.',
  'task.overlapFree': 'No conflicts — this time is all yours.',
  'task.noCategory': 'Uncategorised',

  'modal.newTitle': 'Add a new task',
  'modal.editTitle': 'Edit task',
  'modal.newSubtitle': 'Set aside a focused block of time for something that matters.',
  'modal.editSubtitle': 'Fine-tune the details of this scheduled block.',
  'modal.close': 'Close dialog',

  'field.title': 'Title',
  'field.titlePlaceholder': 'e.g. Deep work session',
  'field.description': 'Description',
  'field.descPlaceholder': 'Add notes, goals, or anything you want to remember…',
  'field.category': 'Category',
  'field.categoryPlaceholder': 'e.g. Work, Study, Personal',
  'field.day': 'Day',
  'field.start': 'Starts',
  'field.end': 'Ends',
  'field.color': 'Color',
  'field.colorGroup': 'Task color',
  'field.hour': 'Start hour',
  'field.minute': 'Start minute',
  'field.endHour': 'End hour',
  'field.endMinute': 'End minute',
  'field.durationPresets': 'Quick duration',
  'field.durationPreset': 'Set a {duration} task',
  'field.decrease': 'Earlier',
  'field.increase': 'Later',

  'error.titleRequired': 'Please enter a title for this task.',
  'error.titleLong': 'Keep the title under 80 characters.',
  'error.endAfterStart': 'The end time must be later than the start time.',
  'error.invalidTime': 'Please choose a valid time in 15-minute steps.',
  'error.checkFields': 'Please fix the highlighted fields before saving.',

  'conflict.title': 'Time conflict',
  'conflict.message':
    'This task cannot be scheduled because its time range overlaps with another existing task.',
  'conflict.with': 'Overlaps with',
  'conflict.range': '{start} – {end}',
  'conflict.detail': '{title} · {start} – {end}',
  'conflict.inline': 'This time overlaps with an existing task. Choose a different slot to continue.',

  'action.cancel': 'Cancel',
  'action.saveNew': 'Add to schedule',
  'action.saveEdit': 'Save changes',
  'action.delete': 'Delete task',
  'action.keep': 'Keep task',
  'action.deleteConfirm': 'Delete task',
  'action.clearConfirm': 'Clear week',
  'action.gotIt': 'Dismiss',

  'toast.created': 'Task added to your week.',
  'toast.updated': 'Task updated successfully.',
  'toast.deleted': 'Task removed from your week.',
  'toast.cleared': 'Weekly schedule cleared.',
  'toast.savedLocally': 'Your changes are saved in this browser.',

  'confirm.deleteTitle': 'Delete this task?',
  'confirm.deleteBody':
    '“{title}” will be permanently removed from your week. This action cannot be undone.',
  'confirm.clearTitle': 'Clear the whole week?',
  'confirm.clearBody':
    'All {count} scheduled tasks will be permanently removed. This action cannot be undone.',
  'confirm.clearBodyOne':
    'Your scheduled task will be permanently removed. This action cannot be undone.',

  'category.deepWork': 'Deep Work',
  'category.meeting': 'Meeting',
  'category.study': 'Study',
  'category.personal': 'Personal',
  'category.health': 'Health',
  'category.errands': 'Errands',

  'day.sat': 'Saturday',
  'day.sun': 'Sunday',
  'day.mon': 'Monday',
  'day.tue': 'Tuesday',
  'day.wed': 'Wednesday',
  'day.thu': 'Thursday',
  'day.fri': 'Friday',

  'color.emerald': 'Emerald',
  'color.mint': 'Mint',
  'color.sky': 'Sky Blue',
  'color.royal': 'Royal Blue',
  'color.lavender': 'Lavender',
  'color.purple': 'Purple',
  'color.rose': 'Rose',
  'color.pink': 'Pink',
  'color.coral': 'Coral',
  'color.orange': 'Orange',
  'color.amber': 'Amber',
  'color.yellow': 'Yellow',
  'color.lime': 'Lime',
  'color.teal': 'Teal',
  'color.slate': 'Slate',

  'footer.privacy': 'Your plans stay private — saved only in this browser.',
  'footer.note': 'Designed for calmer, clearer weeks.',

  'pdf.kicker': 'Lumina · Weekly Planner',
  'pdf.title': 'Weekly Planner',
  'pdf.generated': 'Generated {date}',
  'pdf.scheduled': 'Scheduled time',
  'pdf.tasks': 'Planned tasks',
  'pdf.keyTitle': 'Task key',
  'pdf.keyHint': 'Numbered blocks & extra notes',
  'pdf.empty': 'No tasks scheduled for this week yet.',
  'pdf.footer': 'Crafted with Lumina Weekly Planner',
  'pdf.page': 'Page 1 of 1',
  'pdf.min': 'min',
} as const;

export type TranslationKey = keyof typeof en;

const fa: Record<TranslationKey, string> = {
  'brand.name': 'لومینا',
  'brand.tagline': 'برنامه‌ریز هفتگی',
  'brand.home': 'لومینا — صفحه اصلی برنامه‌ریز هفتگی',

  'lang.group': 'زبان',
  'lang.fa': 'فارسی',
  'lang.en': 'English',
  'lang.toFa': 'تغییر زبان به فارسی',
  'lang.toEn': 'تغییر زبان به انگلیسی',

  'theme.group': 'پوسته',
  'theme.light': 'روشن',
  'theme.dark': 'تیره',
  'theme.system': 'سیستم',
  'theme.lightTip': 'حالت روشن',
  'theme.darkTip': 'حالت تیره',
  'theme.systemTip': 'هماهنگ با پوسته سیستم',

  'export.button': 'دریافت PDF',
  'export.busy': 'در حال آماده‌سازی PDF…',
  'export.tip': 'دریافت برنامه هفتگی به‌صورت PDF آماده چاپ در قطع A4',
  'export.success': 'فایل PDF برنامه هفتگی آماده شد.',
  'export.error': 'در تهیه فایل PDF مشکلی پیش آمد. لطفاً دوباره تلاش کنید.',

  'thisWeek': 'این هفته',
  'hero.title': 'هفته‌ات را با آرامش بچین.',
  'hero.subtitle': 'برای هر اولویت زمانی مشخص کن، روی هدفت تمرکز کن و کل هفته را یک‌جا ببین.',
  'hero.eyebrow': 'نمای کلی هفته',

  'stat.hours': 'زمان برنامه‌ریزی‌شده',
  'stat.hoursUnit': 'ساعت',
  'stat.tasks': 'برنامه‌های هفته',
  'stat.tasksSub': 'در تقویم تو',
  'stat.busiest': 'پرمشغله‌ترین روز',
  'stat.busiestEmpty': 'هنوز برنامه‌ای نیست',

  'panel.title': 'برنامه هفتگی',
  'panel.hint': 'روی هر زمان خالی کلیک کن تا برای کارهای مهم وقت بگذاری.',
  'panel.newTask': 'برنامه جدید',
  'panel.today': 'امروز',
  'panel.todayTip': 'رفتن به امروز و زمان فعلی',
  'panel.start': 'ابتدای روز',
  'panel.startTip': 'بازگشت به ۰۰:۰۰',
  'panel.clear': 'پاک کردن هفته',
  'panel.clearTip': 'حذف همه برنامه‌های این هفته',
  'panel.timeColumn': 'زمان',
  'panel.now': 'اکنون',
  'panel.todayBadge': 'امروز',
  'panel.precision': 'دقت ۱۵ دقیقه‌ای • از تداخل خودکار برنامه‌ها جلوگیری می‌شود',
  'panel.localTime': 'زمان محلی',
  'panel.scrollHint': 'برای دیدن ۲۴ ساعت، جدول را افقی بکش',
  'panel.gridLabel': 'جدول هفتگی، ۲۴ ساعت در ۷ روز',

  'empty.title': 'هفته‌ات مثل یک بوم سفید است',
  'empty.body': 'روی هر زمان خالی در جدول کلیک کن یا اولین برنامه‌ات را از اینجا اضافه کن.',
  'empty.cta': 'ثبت اولین برنامه',

  'grid.addTaskAria': 'افزودن برنامه در {day} ساعت {time}',
  'grid.editTaskAria': 'ویرایش برنامه {title}، {day}، {time}',

  'task.duration': 'مدت',
  'task.optional': 'اختیاری',
  'task.editHint': 'برای ویرایش کلیک کن',
  'task.noDescription': 'توضیحی ثبت نشده است.',
  'task.overlapFree': 'بدون تداخل — این زمان کاملاً در اختیار توست.',
  'task.noCategory': 'بدون دسته‌بندی',

  'modal.newTitle': 'افزودن برنامه جدید',
  'modal.editTitle': 'ویرایش برنامه',
  'modal.newSubtitle': 'برای کارهای مهم، زمانی مشخص و آرام در نظر بگیر.',
  'modal.editSubtitle': 'جزئیات این برنامه را دقیق‌تر کن.',
  'modal.close': 'بستن پنجره',

  'field.title': 'عنوان',
  'field.titlePlaceholder': 'مثلاً: تمرکز عمیق روی پروژه',
  'field.description': 'توضیحات',
  'field.descPlaceholder': 'یادداشت، هدف یا هر چیزی که لازم است بدانی را اینجا بنویس…',
  'field.category': 'دسته‌بندی',
  'field.categoryPlaceholder': 'مثلاً: کار، مطالعه، شخصی',
  'field.day': 'روز',
  'field.start': 'شروع',
  'field.end': 'پایان',
  'field.color': 'رنگ',
  'field.colorGroup': 'رنگ برنامه',
  'field.hour': 'ساعت شروع',
  'field.minute': 'دقیقه شروع',
  'field.endHour': 'ساعت پایان',
  'field.endMinute': 'دقیقه پایان',
  'field.durationPresets': 'مدت سریع',
  'field.durationPreset': 'تنظیم مدت برنامه به {duration}',
  'field.decrease': 'یک ربع زودتر',
  'field.increase': 'یک ربع دیرتر',

  'error.titleRequired': 'لطفاً عنوانی برای این برنامه وارد کن.',
  'error.titleLong': 'عنوان باید حداکثر ۸۰ کاراکتر باشد.',
  'error.endAfterStart': 'زمان پایان باید بعد از زمان شروع باشد.',
  'error.invalidTime': 'لطفاً زمان معتبری را در بازه‌های ۱۵ دقیقه‌ای انتخاب کن.',
  'error.checkFields': 'لطفاً موارد مشخص‌شده را پیش از ذخیره اصلاح کن.',

  'conflict.title': 'تداخل زمانی',
  'conflict.message':
    'امکان ثبت این برنامه وجود ندارد؛ این بازه زمانی با برنامه دیگری تداخل دارد.',
  'conflict.with': 'تداخل با',
  'conflict.range': '{start} تا {end}',
  'conflict.detail': '{title} · {start} تا {end}',
  'conflict.inline': 'این بازه زمانی با یک برنامه دیگر تداخل دارد. برای ادامه، زمان دیگری انتخاب کن.',

  'action.cancel': 'انصراف',
  'action.saveNew': 'افزودن به برنامه',
  'action.saveEdit': 'ذخیره تغییرات',
  'action.delete': 'حذف برنامه',
  'action.keep': 'نگه داشتن برنامه',
  'action.deleteConfirm': 'حذف برنامه',
  'action.clearConfirm': 'پاک کردن هفته',
  'action.gotIt': 'متوجه شدم',

  'toast.created': 'برنامه با موفقیت به هفته‌ات اضافه شد.',
  'toast.updated': 'تغییرات برنامه با موفقیت ذخیره شد.',
  'toast.deleted': 'برنامه از هفته‌ات حذف شد.',
  'toast.cleared': 'برنامه هفتگی پاک شد.',
  'toast.savedLocally': 'تغییرات در همین مرورگر ذخیره می‌شود.',

  'confirm.deleteTitle': 'این برنامه حذف شود؟',
  'confirm.deleteBody':
    'برنامه «{title}» برای همیشه از هفته‌ات حذف می‌شود. این کار قابل بازگشت نیست.',
  'confirm.clearTitle': 'کل هفته پاک شود؟',
  'confirm.clearBody':
    'همه {count} برنامه این هفته برای همیشه حذف می‌شوند. این کار قابل بازگشت نیست.',
  'confirm.clearBodyOne': 'تنها برنامه این هفته برای همیشه حذف می‌شود. این کار قابل بازگشت نیست.',

  'category.deepWork': 'تمرکز عمیق',
  'category.meeting': 'جلسه',
  'category.study': 'مطالعه',
  'category.personal': 'شخصی',
  'category.health': 'سلامت',
  'category.errands': 'کارهای روزمره',

  'day.sat': 'شنبه',
  'day.sun': 'یک‌شنبه',
  'day.mon': 'دوشنبه',
  'day.tue': 'سه‌شنبه',
  'day.wed': 'چهارشنبه',
  'day.thu': 'پنج‌شنبه',
  'day.fri': 'جمعه',

  'color.emerald': 'زمردی',
  'color.mint': 'نعناعی',
  'color.sky': 'آبی آسمانی',
  'color.royal': 'آبی سلطنتی',
  'color.lavender': 'یاسی',
  'color.purple': 'بنفش',
  'color.rose': 'رز',
  'color.pink': 'صورتی',
  'color.coral': 'مرجانی',
  'color.orange': 'نارنجی',
  'color.amber': 'کهربایی',
  'color.yellow': 'زرد',
  'color.lime': 'لیمویی',
  'color.teal': 'سبزآبی',
  'color.slate': 'خاکستری',

  'footer.privacy': 'برنامه‌هایت پیش خودت می‌ماند — فقط در همین مرورگر ذخیره می‌شود.',
  'footer.note': 'برای هفته‌هایی آرام‌تر و شفاف‌تر.',

  'pdf.kicker': 'لومینا · برنامه‌ریز هفتگی',
  'pdf.title': 'برنامه هفتگی',
  'pdf.generated': 'تهیه‌شده در {date}',
  'pdf.scheduled': 'زمان برنامه‌ریزی‌شده',
  'pdf.tasks': 'برنامه‌های هفته',
  'pdf.keyTitle': 'راهنمای برنامه‌ها',
  'pdf.keyHint': 'بازه‌های کوتاه و یادداشت‌های بیشتر',
  'pdf.empty': 'برای این هفته هنوز برنامه‌ای ثبت نشده است.',
  'pdf.footer': 'ساخته‌شده با برنامه‌ریز هفتگی لومینا',
  'pdf.page': 'صفحه ۱ از ۱',
  'pdf.min': 'دقیقه',
};

const dictionaries: Record<Lang, Record<TranslationKey, string>> = { en, fa };

export function translate(
  lang: Lang,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  let value = dictionaries[lang][key] ?? en[key] ?? key;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
  }
  return value;
}

export type Translator = (key: TranslationKey, vars?: Record<string, string | number>) => string;

export function createTranslator(lang: Lang): Translator {
  return (key, vars) => translate(lang, key, vars);
}

/** Convert Latin digits into Persian numerals, preserving padding and punctuation. */
export function localizeDigits(input: string | number, lang: Lang): string {
  const raw = String(input);
  if (lang === 'en') return raw;
  return raw.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

export const CATEGORY_KEYS: TranslationKey[] = [
  'category.deepWork',
  'category.meeting',
  'category.study',
  'category.personal',
  'category.health',
  'category.errands',
];

export const DAY_NAME_KEYS = {
  sat: 'day.sat',
  sun: 'day.sun',
  mon: 'day.mon',
  tue: 'day.tue',
  wed: 'day.wed',
  thu: 'day.thu',
  fri: 'day.fri',
} as const satisfies Record<string, TranslationKey>;
