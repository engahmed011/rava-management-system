export type TextCategory =
  | 'navigation'
  | 'section_titles'
  | 'buttons'
  | 'dialogs'
  | 'tables'
  | 'dashboard'
  | 'reports'
  | 'telegram';

export interface TextDefinition {
  key: string;
  category: TextCategory;
  label: string;
  defaultText: string;
  inputType?: 'text' | 'textarea';
}

export const CATEGORY_LABELS: Record<TextCategory, { name: string; icon: string }> = {
  navigation: { name: 'الملاحة والقوائم (Main Navigation)', icon: '🧭' },
  section_titles: { name: 'عناوين الأقسام (Section Titles)', icon: '📌' },
  buttons: { name: 'الأزرار والتحكم (Buttons)', icon: '🔘' },
  dialogs: { name: 'النوافذ والتنبيهات (Dialogs & Alerts)', icon: '💬' },
  tables: { name: 'الجداول والترويسات (Tables & Headers)', icon: '📊' },
  dashboard: { name: 'لوحة القيادة والبطاقات (Dashboard & Cards)', icon: '🎮' },
  reports: { name: 'التقارير ومصنفات Excel (Reports & Excel)', icon: '📑' },
  telegram: { name: 'إشعارات البوت والتليجرام (Telegram Notifications)', icon: '✈️' },
};

export const DEFAULT_TEXT_CATALOG: TextDefinition[] = [
  // 1. MAIN NAVIGATION
  { key: 'nav_home', category: 'navigation', label: 'عنصر شريط الملاحة: الرئيسية', defaultText: 'الرئيسية' },
  { key: 'nav_settings', category: 'navigation', label: 'عنصر شريط الملاحة: الإعدادات', defaultText: 'الإعدادات' },
  { key: 'nav_branches', category: 'navigation', label: 'عنصر شريط الملاحة: إدارة الفروع', defaultText: 'إدارة الفروع' },
  { key: 'nav_users', category: 'navigation', label: 'عنصر شريط الملاحة: إدارة المستخدمين', defaultText: 'إدارة المستخدمين' },
  { key: 'nav_reports', category: 'navigation', label: 'عنصر شريط الملاحة: تقارير Excel', defaultText: 'تقارير Excel' },
  { key: 'nav_notifications', category: 'navigation', label: 'عنصر شريط الملاحة: الإشعارات', defaultText: 'الإشعارات' },
  { key: 'nav_login', category: 'navigation', label: 'زر شريط الملاحة: تسجيل الدخول', defaultText: 'تسجيل الدخول' },
  { key: 'nav_logout', category: 'navigation', label: 'زر شريط الملاحة: تسجيل الخروج', defaultText: 'تسجيل الخروج' },
  { key: 'nav_dashboard', category: 'navigation', label: 'عنوان شريط الملاحة: لوحة التحكم', defaultText: 'لوحة التحكم' },
  { key: 'nav_activity_log', category: 'navigation', label: 'عنوان شريط الملاحة: سجل النشاطات', defaultText: 'سجل النشاطات' },
  { key: 'nav_telegram_bot', category: 'navigation', label: 'عنوان شريط الملاحة: إشعارات البوت', defaultText: 'إشعارات البوت' },
  { key: 'nav_sync_engine', category: 'navigation', label: 'عنوان شريط الملاحة: المزامنة والبيانات', defaultText: 'المزامنة والبيانات' },

  // 2. SECTION TITLES
  { key: 'adminDashboardTitle', category: 'section_titles', label: 'عنوان لوحة التحكم الشاملة', defaultText: 'لوحة تحكم الأدمن الشاملة' },
  { key: 'section_branch_settings', category: 'section_titles', label: 'عنوان قسم إعدادات الفروع والأسعار', defaultText: 'إدارة الفروع والأسعار' },
  { key: 'section_game_management', category: 'section_titles', label: 'عنوان قسم إدارة الألعاب والجلسات', defaultText: 'إدارة الألعاب والجلسات' },
  { key: 'section_device_management', category: 'section_titles', label: 'عنوان قسم إدارة الأجهزة والعدادات', defaultText: 'إدارة الأجهزة' },
  { key: 'section_captain_reports', category: 'section_titles', label: 'عنوان قسم تقارير الكباتن', defaultText: 'تقارير الكباتن (Captain Reports)' },
  { key: 'section_game_reports', category: 'section_titles', label: 'عنوان قسم تقارير الألعاب', defaultText: 'تقارير الألعاب (Game Reports)' },
  { key: 'section_reports_center', category: 'section_titles', label: 'عنوان قسم مركز التقارير', defaultText: 'مركز التقارير (Reports Center)' },
  { key: 'section_settings', category: 'section_titles', label: 'عنوان قسم إعدادات النظام الرئيسية', defaultText: 'إعدادات النظام' },
  { key: 'section_users', category: 'section_titles', label: 'عنوان قسم إدارة المستخدمين للحسابات', defaultText: 'إدارة حسابات المدراء والكباتن' },
  { key: 'section_branding', category: 'section_titles', label: 'عنوان قسم الهوية واللوجو', defaultText: 'الهوية البصرية واللوجو' },
  { key: 'section_telegram', category: 'section_titles', label: 'عنوان قسم إشعارات التليجرام', defaultText: 'إعدادات بوت Telegram' },
  { key: 'section_activity_log', category: 'section_titles', label: 'عنوان قسم سجل النشاطات والأحداث', defaultText: 'سجل النشاطات والأحداث' },
  { key: 'section_dynamic_texts', category: 'section_titles', label: 'عنوان قسم إدارة النصوص الديناميكية', defaultText: 'إدارة النصوص والرسائل الديناميكية' },

  // 3. BUTTONS
  { key: 'btn_save', category: 'buttons', label: 'زر الإجراء: حفظ التغييرات', defaultText: 'حفظ التغييرات' },
  { key: 'btn_cancel', category: 'buttons', label: 'زر الإجراء: إلغاء', defaultText: 'إلغاء' },
  { key: 'btn_add', category: 'buttons', label: 'زر الإجراء: إضافة جديد', defaultText: 'إضافة' },
  { key: 'btn_edit', category: 'buttons', label: 'زر الإجراء: تعديل', defaultText: 'تعديل' },
  { key: 'btn_delete', category: 'buttons', label: 'زر الإجراء: حذف', defaultText: 'حذف' },
  { key: 'btn_confirm', category: 'buttons', label: 'زر الإجراء: تأكيد الإجراء', defaultText: 'تأكيد' },
  { key: 'btn_back', category: 'buttons', label: 'زر الإجراء: رجوع', defaultText: 'رجوع' },
  { key: 'btn_close', category: 'buttons', label: 'زر الإجراء: إغلاق', defaultText: 'إغلاق' },
  { key: 'startGameLabel', category: 'buttons', label: 'زر الجلسة: بدء الجلسة', defaultText: 'بدء الجلسة' },
  { key: 'pauseGameLabel', category: 'buttons', label: 'زر الجلسة: إيقاف مؤقت', defaultText: 'إيقاف مؤقت' },
  { key: 'resumeGameLabel', category: 'buttons', label: 'زر الجلسة: استئناف الجلسة', defaultText: 'استئناف' },
  { key: 'stopGameLabel', category: 'buttons', label: 'زر الجلسة: إيقاف وإنهاء الجلسة', defaultText: 'إيقاف وإنهاء' },
  { key: 'cancelGameLabel', category: 'buttons', label: 'زر الجلسة: إلغاء الجلسة', defaultText: 'إلغاء الجلسة' },
  { key: 'switchGameLabel', category: 'buttons', label: 'زر الجلسة: تبديل الجهاز', defaultText: 'تبديل الجهاز' },
  { key: 'staffModeLabel', category: 'buttons', label: 'زر الجلسة: تفعيل وضع الاستاف', defaultText: 'وضع الاستاف (Staff)' },
  { key: 'shiftEndButtonText', category: 'buttons', label: 'زر الشيفت: إنهاء الشيفت وتصفير العدادات', defaultText: 'إنهاء الشيفت وتصفير العدادات' },
  { key: 'loginButtonText', category: 'buttons', label: 'زر الشاشة: دخول النظام', defaultText: 'دخول النظام / LOGIN' },
  { key: 'btn_reset_defaults', category: 'buttons', label: 'زر الإعدادات: استعادة النصوص الافتراضية', defaultText: 'استعادة النصوص الافتراضية' },
  { key: 'btn_export_json', category: 'buttons', label: 'زر الملفات: تصدير JSON', defaultText: 'تصدير الملف (JSON)' },
  { key: 'btn_import_json', category: 'buttons', label: 'زر الملفات: استيراد JSON', defaultText: 'استيراد ملف (JSON)' },
  { key: 'btn_download_excel', category: 'buttons', label: 'زر التقرير: تصدير Excel الآن', defaultText: 'تصدير الملف الآن (Download Excel)' },

  // 4. DIALOGS & ALERTS
  { key: 'dialog_confirm_title', category: 'dialogs', label: 'عنوان نافذة التأكيد العامة', defaultText: 'تأكيد الإجراء' },
  { key: 'dialog_confirm_desc', category: 'dialogs', label: 'وصف نافذة التأكيد العامة', defaultText: 'هل أنت تأكد من رغبتك في الاستمرار بهذا الإجراء؟', inputType: 'textarea' },
  { key: 'dialog_reset_texts_title', category: 'dialogs', label: 'عنوان نافذة استعادة النصوص الافتراضية', defaultText: 'تأكيد استعادة النصوص الافتراضية' },
  { key: 'dialog_reset_texts_desc', category: 'dialogs', label: 'وصف نافذة استعادة النصوص الافتراضية', defaultText: 'سيتم إعادة جميع نصوص ورسائل النظام إلى قيمها الافتراضية الأولى. هل تريد المتابعة؟', inputType: 'textarea' },
  { key: 'dialog_end_shift_title', category: 'dialogs', label: 'عنوان نافذة إنهاء الشيفت', defaultText: 'تأكيد إنهاء الشيفت وتصفير العدادات' },
  { key: 'dialog_end_shift_desc', category: 'dialogs', label: 'وصف نافذة إنهاء الشيفت', defaultText: 'هل أنت متأكد من إنهاء الشيفت وتصفير العدادات وأرشفة بيانات الجلسات الحالية؟', inputType: 'textarea' },
  { key: 'dialog_password_prompt_title', category: 'dialogs', label: 'عنوان نافذة كلمة السر لتقارير الكباتن', defaultText: 'تأكيد كلمة السر لتقارير الكباتن' },
  { key: 'dialog_password_prompt_desc', category: 'dialogs', label: 'وصف نافذة كلمة السر لتقارير الكباتن', defaultText: 'خاص للكباتن وحماية البيانات' },
  { key: 'val_password_required', category: 'dialogs', label: 'تنبيه إدخال كلمة السر', defaultText: 'أدخل كلمة السر' },
  { key: 'val_password_incorrect', category: 'dialogs', label: 'تنبيه خطأ كلمة السر', defaultText: 'كلمة السر غير صحيحة' },
  { key: 'msg_save_success', category: 'dialogs', label: 'رسالة نجاح الحفظ', defaultText: 'تم حفظ التغييرات بنجاح!' },
  { key: 'msg_save_error', category: 'dialogs', label: 'رسالة خطأ الحفظ', defaultText: 'حدث خطأ أثناء حفظ التغييرات!' },
  { key: 'msg_export_success', category: 'dialogs', label: 'رسالة نجاح تصدير التقرير', defaultText: 'تم تصدير التقرير بنجاح!' },
  { key: 'msg_import_success', category: 'dialogs', label: 'رسالة نجاح استيراد النصوص', defaultText: 'تم استيراد النصوص بنجاح!' },
  { key: 'msg_import_error', category: 'dialogs', label: 'رسالة خطأ استيراد النصوص', defaultText: 'ملف JSON غير صالح أو تالف!' },
  { key: 'voiceAlert60s', category: 'dialogs', label: 'التنبيه الصوتي: متبقي 60 ثانية', defaultText: '60 seconds remaining' },
  { key: 'voiceAlert30s', category: 'dialogs', label: 'التنبيه الصوتي: متبقي 30 ثانية', defaultText: '30 seconds remaining' },
  { key: 'voiceAlertFinished', category: 'dialogs', label: 'التنبيه الصوتي: انتهت الجلسة', defaultText: 'game session finished' },

  // 5. TABLES & HEADERS
  { key: 'col_id', category: 'tables', label: 'عنوان العمود: المعرف (ID)', defaultText: 'المعرف (ID)' },
  { key: 'col_name', category: 'tables', label: 'عنوان العمود: الاسم', defaultText: 'الاسم' },
  { key: 'col_category', category: 'tables', label: 'عنوان العمود: الفئة / التصنيف', defaultText: 'الفئة' },
  { key: 'col_price', category: 'tables', label: 'عنوان العمود: السعر', defaultText: 'السعر' },
  { key: 'col_status', category: 'tables', label: 'عنوان العمود: الحالة', defaultText: 'الحالة' },
  { key: 'col_time_remaining', category: 'tables', label: 'عنوان العمود: الوقت المتبقي', defaultText: 'الوقت المتبقي' },
  { key: 'col_elapsed_time', category: 'tables', label: 'عنوان العمود: الوقت المنقضي', defaultText: 'الوقت المنقضي' },
  { key: 'col_user', category: 'tables', label: 'عنوان العمود: الكابتن / المستخدم', defaultText: 'المستخدم / الكابتن' },
  { key: 'col_timestamp', category: 'tables', label: 'عنوان العمود: التاريخ والوقت', defaultText: 'التاريخ والوقت' },
  { key: 'col_actions', category: 'tables', label: 'عنوان العمود: الإجراءات والتحكم', defaultText: 'الإجراءات والتحكم' },
  { key: 'col_branch', category: 'tables', label: 'عنوان العمود: الفرع', defaultText: 'الفرع' },
  { key: 'col_details', category: 'tables', label: 'عنوان العمود: التفاصيل', defaultText: 'التفاصيل' },
  { key: 'col_notes', category: 'tables', label: 'عنوان العمود: الملاحظات', defaultText: 'الملاحظات' },

  // 6. DASHBOARD & CARDS
  { key: 'appName', category: 'dashboard', label: 'اسم النظام الرئيسي', defaultText: 'RAVA' },
  { key: 'appSubtitle', category: 'dashboard', label: 'العنوان الفرعي للمنظومة', defaultText: 'GAMING & ENTERTAINMENT CENTER' },
  { key: 'codePlaceholder', category: 'dashboard', label: 'نص التلميح لكود الفرع/الأدمن', defaultText: 'أدخل كود الفرع للشيفت أو كود الأدمن' },
  { key: 'card_total_revenue', category: 'dashboard', label: 'بطاقة الإحصائية: إجمالي إيراد الشيفت', defaultText: 'إجمالي الإيراد للشيفت' },
  { key: 'card_active_devices', category: 'dashboard', label: 'بطاقة الإحصائية: الأجهزة النشطة حالياً', defaultText: 'الأجهزة النشطة حالياً' },
  { key: 'card_total_sessions', category: 'dashboard', label: 'بطاقة الإحصائية: إجمالي الجلسات المشغلة', defaultText: 'إجمالي الجلسات المشغلة' },
  { key: 'card_staff_sessions', category: 'dashboard', label: 'بطاقة الإحصائية: جلسات وضع الاستاف', defaultText: 'جلسات وضع الاستاف' },
  { key: 'status_running', category: 'dashboard', label: 'شارة حالة الجهاز: جاري اللعب', defaultText: 'جاري اللعب' },
  { key: 'status_paused', category: 'dashboard', label: 'شارة حالة الجهاز: مؤقت', defaultText: 'مؤقت' },
  { key: 'status_available', category: 'dashboard', label: 'شارة حالة الجهاز: متاح للتشغيل', defaultText: 'متاح للتشغيل' },
  { key: 'status_staff', category: 'dashboard', label: 'شارة حالة الجهاز: وضع الاستاف', defaultText: 'وضع الاستاف' },
  { key: 'footer_copyright', category: 'dashboard', label: 'تذييل الصفحة (Footer Copyright)', defaultText: 'جميع الحقوق محفوظة لنظام RAVA © 2026' },
  { key: 'empty_logs_msg', category: 'dashboard', label: 'رسالة الحالة الفارغة: سجلات النشاط', defaultText: 'لا توجد سجلات نشاط مسجلة حالياً' },
  { key: 'empty_devices_msg', category: 'dashboard', label: 'رسالة الحالة الفارغة: قائمة الأجهزة', defaultText: 'لا توجد أجهزة مضافة في هذا الفرع' },

  // 7. REPORTS & EXCEL
  { key: 'gameDailyReportTitle', category: 'reports', label: 'عنوان تقرير الألعاب اليومي', defaultText: 'تقرير الألعاب اليومي' },
  { key: 'gameWeeklyReportTitle', category: 'reports', label: 'عنوان تقرير الألعاب الأسبوعي', defaultText: 'تقرير الألعاب الأسبوعي' },
  { key: 'gameMonthlyReportTitle', category: 'reports', label: 'عنوان تقرير الألعاب الشهري', defaultText: 'تقرير الألعاب الشهري' },
  { key: 'captainDailyReportTitle', category: 'reports', label: 'عنوان تقرير الكابتن اليومي', defaultText: 'تقرير الكابتن اليومي' },
  { key: 'captainMonthlyReportTitle', category: 'reports', label: 'عنوان تقرير الكابتن الشهري', defaultText: 'تقرير الكابتن الشهري' },
  { key: 'captainQuarterlyReportTitle', category: 'reports', label: 'عنوان تقرير الكابتن الربع سنوي', defaultText: 'تقرير الكابتن الربع سنوي' },
  { key: 'captainYearlyReportTitle', category: 'reports', label: 'عنوان تقرير الكابتن السنوي', defaultText: 'تقرير الكابتن السنوي' },
  { key: 'dailySheetTitle', category: 'reports', label: 'اسم ورقة عمل Excel: الشيفت اليومي', defaultText: 'Daily Checkpoint' },
  { key: 'weeklySheetTitle', category: 'reports', label: 'اسم ورقة عمل Excel: التقرير الأسبوعي', defaultText: 'Weekly Report' },
  { key: 'monthlySheetTitle', category: 'reports', label: 'اسم ورقة عمل Excel: التقرير الشهري', defaultText: 'Monthly Report' },
  { key: 'captainMonthlySheetTitle', category: 'reports', label: 'اسم ورقة عمل Excel: كابتن شهري', defaultText: 'Captain Monthly' },
  { key: 'captainQuarterlySheetTitle', category: 'reports', label: 'اسم ورقة عمل Excel: كابتن ربع سنوي', defaultText: 'Captain Quarterly' },
  { key: 'captainYearlySheetTitle', category: 'reports', label: 'اسم ورقة عمل Excel: كابتن سنوي', defaultText: 'Captain Yearly' },
  { key: 'report_active_branch', category: 'reports', label: 'تسمية حقل اختيار الفرع المفتوح للتقرير', defaultText: 'الفرع المفتوح حالياً للتقرير (Active Branch)' },
  { key: 'report_select_captain', category: 'reports', label: 'تسمية حقل اختيار الكابتن للتقارير', defaultText: 'اختر الكابتن لإنشاء التقارير الخاصة به (Select Captain)' },

  // 8. TELEGRAM NOTIFICATIONS
  { key: 'tg_bot_status_title', category: 'telegram', label: 'عنوان حالة اتصال البوت', defaultText: 'حالة اتصال بوت التليجرام' },
  { key: 'tg_notify_start_session', category: 'telegram', label: 'عنوان إشعار بدء جلسة لعب', defaultText: '🔔 [إشعار بدء جلسة لعب]' },
  { key: 'tg_notify_end_session', category: 'telegram', label: 'عنوان إشعار إنهاء جلسة لعب', defaultText: '🛑 [إشعار إنهاء جلسة لعب]' },
  { key: 'tg_notify_shift_end', category: 'telegram', label: 'عنوان إشعار إنهاء الشيفت', defaultText: '🏁 [إشعار إنهاء شيفت الفرع]' },
  { key: 'tg_notify_staff_mode', category: 'telegram', label: 'عنوان إشعار تفعيل وضع الاستاف', defaultText: '🛡️ [إشعار وضع الاستاف]' },
  { key: 'tg_template_header', category: 'telegram', label: 'ترويسة قالب الرسالة التلقائية', defaultText: 'نظام إشعارات RAVA الآلي' },
  { key: 'tg_test_msg_title', category: 'telegram', label: 'عنوان الرسالة التجريبية للتليجرام', defaultText: 'إشعار تجريبي من نظام RAVA' },
];

export function getDefaultTextsMap(): Record<string, string> {
  const map: Record<string, string> = {};
  DEFAULT_TEXT_CATALOG.forEach((item) => {
    map[item.key] = item.defaultText;
  });
  return map;
}
