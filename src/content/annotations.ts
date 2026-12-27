// لغة الحبر (التعديل 2): لكل قسم كلماته وأنواعها وأيقوناته. لا يغيّر نص content/ شيئًا؛
// يحدد فقط كيف تُرسم كلمات موجودة. اختيرت يدويًا قسمًا قسمًا (لا «كل غامق مصطلح»).
// الأرقام تُكتشف وحدها، و«مثال:» يبدأ خط اليد الأخضر، و[مذاكرة] يطوّق كلماته الغامقة.
import type { Icon } from '@phosphor-icons/react'
import {
  AppWindow, Archive, ArrowCounterClockwise, ArrowLineDown, ArrowSquareIn, ArrowsIn, ArrowsVertical, Bank, Barricade, Bell, Books, Briefcase,
  Calculator, Car, CalendarCheck, Certificate, ChalkboardTeacher, ChartBar, ChatCenteredDots, CloudArrowUp, CloudRain, Columns, Compass, Copy, Crown,
  Crosshair, Door, DoorOpen, DownloadSimple, Eye, EyeSlash, Faders, FileText, FileX, Files, FirstAid, Flag, FlowArrow, FrameCorners, Funnel, Gauge,
  Gear, GitBranch, GlobeHemisphereWest, GraduationCap, GridFour, HandPalm, HardDrives, Heart, Hourglass, IdentificationBadge, Info, Laptop,
  Lifebuoy, LightningSlash, Lightbulb, LinkBreak, LinkSimple, ListChecks, ListNumbers, LockKeyOpen, LockSimple, MapPin, Monitor, Moon, Notebook,
  Package, PencilSimple, Percent, PhoneCall, PlugsConnected, Plant, Pulse, PuzzlePiece, Quotes, Record, Ruler, Scan, Scroll, Seal, SealCheck,
  SignIn, Sliders, SquaresFour, Stack, Star, Tag, Table, TextAa, Thermometer, ThumbsUp, Toolbox, Tornado, Trash, TrendUp, Triangle, Umbrella,
  UserCheck, UserCircle, UserFocus, UserGear, UserMinus, UserPlus, VideoCamera, Vault, Wall, WifiHigh, WifiSlash, Wrench, BuildingOffice, Buildings,
  Flask, Shield,
  ArrowsClockwise, ArrowsLeftRight, Binoculars, BookOpen, Bug, ChartLineUp, ChatsCircle, CheckCircle, Cloud, CloudLightning, Code, Coins, Cpu,
  Database, Detective, DeviceMobile, Drop, Envelope, Fingerprint, Fire, FishSimple, Gavel, Globe, HandGrabbing, Hammer, Handshake,
  IdentificationCard, Key, Lightning, Lock, LockKey, LockOpen, MagnifyingGlass, Megaphone, Money, Password, Prohibit, Robot, Scales, ShieldCheck,
  ShieldStar, ShieldWarning, Siren, Strategy, Target, UserCircleGear, Users, Warning, Waves, Wind, WarningOctagon, Calendar,
} from '@phosphor-icons/react'

/** لون كل فصل: العنوان الكبير والرسمة والفهرس */
export const CHAPTER_COLOR: Record<number, string> = {
  1: '#F58A6F', 2: '#7FB8F0', 3: '#5FCFB0', 4: '#C9A6F0', 5: '#F0B95A', 6: '#F590B8', 7: '#9FB0F5',
}

/** رسمة هجوم: أيقونة كبيرة، وأخرى صغيرة عالقة بها، وكلمته المميزة (كلمات موجودة في القسم) */
export interface Drawing {
  icon: Icon
  with?: Icon
  key: string
}

export interface SectionAnn {
  /** أيقونة القسم الكبيرة */
  icon: Icon
  /** مصطلحات: أزرق فاتح غامق، والإنجليزي بجانبها */
  terms?: string[]
  /** كلمات مميزة: ضربة قلم تظليل */
  keys?: string[]
  /** أيقونة لكل بند رئيسي، بأول نصه (أو أول خلية في الصف) */
  items?: [string, Icon][]
  /** أيقونات محطات كل [تسلسل] في القسم، بالترتيب */
  steps?: Icon[][]
  /** رسمات الهجمات: بأول نص العنوان الفرعي أو الصف */
  drawings?: [string, Drawing][]
  /** جدول تُقرأ أعمدته مجموعات (رؤوسه أصناف) */
  columns?: boolean
  /** أيقونات رؤوس الأعمدة حين تكون الأعمدة أصنافًا */
  heads?: Icon[]
  /** رسم تفاعلي في رأس القسم (التعديل 2: «الحياة») */
  art?: Art
  /** ختم بجانب العنوان الفرعي الذي يبدأ بالنص: أخضر «ok» أو أحمر «no» */
  stamps?: [string, 'ok' | 'no'][]
  /** مفتاح تشغيل أو إيقاف بجانب صفوف الإعدادات التي يقول اسمها ذلك («تفعيل» أو «تلقائيًا» تشغيل، «إيقاف» إيقاف) */
  switches?: boolean
  /** تسلسلات تُرسم سلّمًا صاعدًا (بترتيبها في القسم) */
  ladder?: number[]
}

/** الرسوم التفاعلية: كل نصوصها تُقرأ من القسم نفسه وقت العرض */
export type Art =
  | { kind: 'cia'; side: 0 | 1 | 2 }
  | { kind: 'crypto' }
  | { kind: 'gates' }
  | { kind: 'cameras' }
  | { kind: 'matrix' }

export const ANNOTATIONS: Record<string, SectionAnn> = {
  's-1.1': {
    icon: ShieldCheck,
    keys: ['ضرورة ملحة'],
    items: [['فقدان الثقة', Handshake], ['أضرار مالية', Coins], ['انتهاكات قانونية', Gavel]],
  },
  's-1.2': {
    icon: ShieldStar,
    terms: ['أمن المعلومات Information Security', 'إدارة المخاطر Risk Management'],
    keys: ['الوصول غير المصرح به، والتعديل، أو التدمير', 'تحديد، تقييم، والتعامل مع'],
    steps: [[Binoculars, Scales, Strategy]],
  },
  's-1.3': {
    icon: Globe,
    terms: ['الأمن السيبراني Cybersecurity'],
    keys: ['الفضاء الرقمي'],
    items: [['حماية البيانات', Lock], ['ضمان استمرارية العمل', ArrowsClockwise], ['الامتثال', Gavel]],
  },
  's-1.4': {
    icon: Fingerprint,
    terms: ['MFA (Multi-Factor Authentication)'],
    keys: ['أكثر من شكل من أشكال التحقق'],
    steps: [[Password, DeviceMobile, Key]],
  },
  's-1.5': {
    icon: ArrowsLeftRight,
    keys: ['ليسا متطابقين'],
    items: [['أمن المعلومات', ShieldCheck], ['الأمن السيبراني', Globe]],
  },
  's-1.6': {
    icon: Target,
    items: [
      ['حماية البيانات الحساسة', Lock], ['التقليل من المخاطر المالية', Coins], ['الحفاظ على السمعة', Handshake],
      ['الامتثال للقوانين والتشريعات', Gavel], ['ضمان استمرارية العمل', ArrowsClockwise],
    ],
  },
  's-1.7': {
    icon: ChartLineUp,
    items: [
      ['زيادة التهديدات السيبرانية', Siren], ['التوسع في التحول الرقمي', DeviceMobile], ['تزايد الاعتماد على السحابة', Cloud],
      ['التطور التكنولوجي السريع', Robot], ['زيادة الوعي العام', Megaphone],
    ],
  },
  's-1.8': {
    icon: Warning,
    columns: true,
    heads: [Cpu, Users, CloudLightning],
    items: [
      ['البرمجيات الخبيثة', Bug], ['هجمات التصيد', FishSimple], ['ثغرات الأمان', ShieldWarning], ['هجمات الحرمان من الخدمة', Prohibit],
      ['الاختراقات الداخلية', Detective], ['الأخطاء البشرية', Warning], ['الهجمات الاجتماعية', ChatsCircle],
      ['الزلازل', Waves], ['الفيضانات', Drop], ['الحرائق', Fire], ['العواصف', Wind],
    ],
  },
  's-1.9': {
    icon: Target,
    items: [['السرقة', HandGrabbing], ['التخريب', Hammer], ['الابتزاز', Money], ['التجسس', Binoculars]],
  },
  's-1.10': {
    icon: Lightning,
    items: [['التقليدي', Password], ['العكسي', ArrowsClockwise], ['القاموس', BookOpen], ['ضغط (حشو) بيانات الاعتماد', Database]],
    steps: [
      [Envelope, FishSimple, Detective, LockOpen],
      [Password, ArrowsClockwise, CheckCircle],
      [MagnifyingGlass, Database, UserCircleGear],
    ],
    drawings: [
      ['1) حجب الخدمة', { icon: Prohibit, with: Globe, key: 'الطلبات الخادعة' }],
      ['2) التصيد', { icon: FishSimple, with: Envelope, key: 'خداع المستخدمين' }],
      ['3) البرمجيات الخبيثة', { icon: Bug, key: 'لمكاسب مالية أو بدافع التخريب' }],
      ['4) الرجل في المنتصف', { icon: Detective, with: ArrowsLeftRight, key: 'يعترض بين اتصالين' }],
      ['5) القوة الغاشمة', { icon: Hammer, with: Password, key: 'جميع الاحتمالات الممكنة' }],
      ['6) SQL Injection', { icon: Database, with: Code, key: 'أوامر SQL خبيثة في حقول الإدخال' }],
      ['XSS', { icon: Code, with: Globe, key: 'متصفح المستخدم' }],
      ['الفدية', { icon: LockKey, with: Money, key: 'تشفير + دفع' }],
      ['سرقة الهوية', { icon: IdentificationCard, with: Detective, key: 'باسم الضحية' }],
      ['تسرب البيانات', { icon: Drop, with: Database, key: 'تسريب' }],
      ['DNS Spoofing', { icon: Globe, with: WarningOctagon, key: 'توجيه/تعديل DNS' }],
      ['الهندسة الاجتماعية', { icon: ChatsCircle, with: Users, key: 'خداع الأشخاص' }],
      ['Zero-Day', { icon: Bug, with: Calendar, key: 'غير مكتشفة' }],
    ],
  },
  // ───────── الفصل الثاني ─────────
  's-2.1': {
    icon: Triangle,
    terms: ['السرية Confidentiality'],
    keys: ['الأسس الرئيسية', 'السبعينيات', 'مجموعة باحثين'],
    items: [['تسمياته', Tag], ['ركائزه', Triangle], ['هدفه', Target], ['أُبتكر', Calendar], ['بعض المصادر', Scroll]],
  },
  's-2.2': {
    icon: FrameCorners,
    terms: ['إطار عمل'],
    keys: ['مثلما أُرسلت تصل', 'متوفرة عند طلبها'],
    items: [['تعريف', Quotes]],
  },
  's-2.3': {
    icon: EyeSlash,
    art: { kind: 'cia', side: 0 },
    terms: ['الخصوصية Privacy', 'التشفير Encryption', 'التحكم في الوصول Access Control', 'القيود المادية Physical Controls', 'تدريب الموظفين Employees Training', 'إجراءات الهوية IAM'],
    keys: ['المصرح لهم فقط', 'وربما بعض التنفيذيين', 'بالإهمال أو عمدًا'],
    items: [
      ['اختراقات البيانات', Database], ['الهجمات الداخلية', UserMinus], ['الهندسة الاجتماعية', ChatsCircle], ['القوة الغاشمة', Hammer], ['الرجل في المنتصف', Detective],
      ['التشفير', Lock], ['التحكم في الوصول', Key], ['القيود المادية', Wall], ['تدريب الموظفين', ChalkboardTeacher], ['إجراءات الهوية', IdentificationCard],
    ],
  },
  's-2.4': {
    icon: SealCheck,
    art: { kind: 'cia', side: 1 },
    terms: ['سجل المعاملات Transaction Logs'],
    keys: ['التعديل أو الحذف أو الإضافة أو إعادة التركيب أو إعادة التوجيه', 'مبدأ الحد الأدنى من الامتيازات', 'فيزيائيًا'],
    items: [
      ['فساد البيانات', FileX], ['البرمجيات الضارة', Bug], ['التلاعب', HandGrabbing],
      ['التشفير', Lock], ['التحكم في الوصول', Key], ['سجل المعاملات', ListChecks], ['سياسات وإجراءات صارمة', Scroll],
    ],
  },
  's-2.5': {
    icon: PlugsConnected,
    art: { kind: 'cia', side: 2 },
    terms: ['أنظمة احتياطية Redundant Systems', 'موزعات الحمل Load Balancers', 'خطط التعافي من الأزمات Recovery Plans'],
    keys: ['حين الطلب', 'عديمة الفائدة', 'لا يمكن الوصول'],
    items: [
      ['فشل الأجهزة', HardDrives], ['انقطاعات الشبكة', WifiSlash], ['انقطاعات الطاقة', LightningSlash], ['الكوارث الطبيعية', Waves], ['الهجمات السيبرانية', Siren],
      ['أنظمة احتياطية', Copy], ['موزعات الحمل', Scales], ['اختبار وصيانة', Wrench], ['خطط التعافي', ArrowCounterClockwise],
    ],
  },
  's-2.6': {
    icon: Briefcase,
    keys: ['استراتيجي', 'حجر الزاوية'],
    items: [['السرية', EyeSlash], ['السلامة', SealCheck], ['التوافر', PlugsConnected]],
  },
  's-2.7': {
    icon: MagnifyingGlass,
    columns: true,
    terms: ['سرية', 'سلامة', 'توافر'],
  },

  // ───────── الفصل الثالث ─────────
  's-3.1': {
    icon: Strategy,
    terms: ['استراتيجيات تحقيق المثلث الأمني'],
    keys: ['الإجراءات والتقنيات'],
  },
  's-3.2': {
    icon: Lock,
    art: { kind: 'crypto' },
    terms: ['Ciphertext', 'public key cryptography'],
    keys: ['سرية وسلامة', 'مفتاحان', 'والعكس صحيح', 'ولا حتى واتساب', 'قبل دفعها للسحابة'],
    items: [['المتماثل', Key], ['غير المتماثل', LockKeyOpen], ['السحابي', Cloud], ['التام بين الطرفين', ChatsCircle]],
  },
  's-3.3': {
    icon: DoorOpen,
    art: { kind: 'gates' },
    terms: ['التوثيق Authentication', 'التفويض Authorization', 'المراقبة والتسجيل Auditing and Monitoring', 'إدارة المفاتيح Key Management'],
    keys: ['الحقوق والامتيازات', 'نوع الجهاز', 'نوع الشبكة', 'من قام بماذا ومتى', 'إنشاء وتخزين وتوزيع'],
    items: [['الهوية', IdentificationCard], ['الدور', UserGear], ['سياسة الشركة', Scroll], ['السياق', MapPin]],
    steps: [[Fingerprint, ShieldCheck, Eye, Key]],
  },
  's-3.4': {
    icon: IdentificationBadge,
    terms: ['إدارة الهوية Identity Management', 'إدارة الوصول Access Management'],
    keys: ['الوصول المناسب', 'التحكم في الوصول جزء من IAM'],
    items: [['إدارة الهوية', UserPlus], ['التوثيق', Fingerprint], ['التفويض', ShieldCheck], ['إدارة الوصول', Faders], ['المراقبة والتسجيل', Eye], ['إدارة المفاتيح', Key]],
  },
  's-3.5': {
    icon: Barricade,
    keys: ['رقمية أو ورقية'],
    items: [['1. حواجز', Barricade], ['2. أنظمة المراقبة', VideoCamera], ['3. التحكم', Fingerprint], ['4. إجراءات', UserFocus], ['5. البيئات', Thermometer]],
  },
  's-3.6': {
    icon: ChalkboardTeacher,
    terms: ['PDPL', 'GDPR', 'HIPAA'],
    keys: ['أول خط دفاع'],
    items: [['زيادة الوعي', Lightbulb], ['تطوير المهارات', Wrench], ['الامتثال للمعايير', Gavel], ['PDPL', IdentificationCard], ['GDPR', Globe], ['HIPAA', FirstAid]],
  },
  's-3.7': {
    icon: ArrowCounterClockwise,
    keys: ['معدة مسبقًا'],
    steps: [[Warning, ListNumbers, Siren, CloudArrowUp, ChalkboardTeacher, Flask]],
  },

  // ───────── الفصل الرابع ─────────
  's-4.1': {
    icon: UserCircle,
    keys: ['جمع واستخدام وحماية', 'الشفافية والموافقة'],
    items: [['البيانات الشخصية', UserCircle], ['البيانات الحساسة', Fingerprint], ['ظهرت التشريعات', Scales]],
  },
  's-4.2': {
    icon: IdentificationCard,
    terms: ['الشخصية Personal Data', 'الحساسة Sensitive Data'],
    keys: ['مهما كان مصدره أو شكله', 'مباشرة أو غير مباشرة', 'الضرر والإساءة'],
  },
  's-4.3': {
    icon: ArrowsLeftRight,
    items: [['1. مستوى الحساسية', Gauge], ['2. مستوى المخاطر', Warning], ['3. متطلبات', Gavel]],
  },
  's-4.4': {
    icon: Scroll,
    terms: ['سدايا SDAIA'],
    keys: ['والكيانات خارجها', 'موافقة مالكي البيانات', 'تدمير البيانات'],
    items: [['صدر', Seal], ['ينطبق', Globe], ['يهدف', Target], ['سدايا', Bank]],
  },
  's-4.5': {
    icon: CalendarCheck,
    items: [['جامعة الطائف', GraduationCap], ['جهات أخرى', Buildings]],
  },
  's-4.6': {
    icon: Bank,
    terms: ['سدايا SDAIA', 'الحوكمة', 'منصة حوكمة البيانات الوطنية'],
    keys: ['المرجع الوطني'],
    items: [
      ['حوكمة البيانات', Scales], ['توفير الإمكانات', Lightbulb], ['الارتقاء', TrendUp],
      ['المحافظة على خصوصية', Lock], ['المساهمة في حماية', ShieldCheck], ['تعزيز السيادة', Flag], ['بناء سجل', Notebook], ['تعزيز الثقة', Handshake],
      ['أهدافها', Target], ['خدماتها', ListChecks], ['أدواتها', Wrench],
    ],
  },
  's-4.7': {
    icon: GlobeHemisphereWest,
    terms: ['GDPR'],
    keys: ['يعزز سمعة المملكة ويسهل التعاون الدولي', 'للمقيمين', 'كل الشركات'],
  },
  's-4.8': {
    icon: Columns,
    keys: ['دون تأخير', 'بما في ذلك عند نقلها'],
    items: [['المسوغ النظامي', Scales], ['تحديد الغرض', Target], ['الحد الأدنى', ArrowsIn], ['مدة الاحتفاظ', Hourglass], ['حماية البيانات', ShieldCheck]],
  },
  's-4.9': {
    icon: Funnel,
    items: [['من أي نوع', Tag], ['من أي مصدر', ArrowSquareIn], ['بأي شكل', FileText]],
  },
  's-4.10': {
    icon: Handshake,
    terms: ['جهة التحكم Data Controller', 'جهة المعالجة Data Processor'],
    keys: ['تتخذ القرارات', 'المسؤولية', 'التوجيهات'],
    items: [['جهة التحكم', Crown], ['جهة المعالجة', Gear]],
  },
  's-4.11': {
    icon: Megaphone,
    stamps: [['يحق', 'ok'], ['لا يحق', 'no']],
    keys: ['ولم تكن البيانات حساسة'],
  },
  's-4.12': {
    icon: UserCheck,
    items: [['العلم', Info], ['الحصول', DownloadSimple], ['التصحيح', PencilSimple], ['الإتلاف', Trash], ['لا تجوز', Prohibit]],
  },
  's-4.13': {
    icon: ListChecks,
    keys: ['سجل أنشطة المعالجة', 'وسجلات لإثبات الالتزام'],
    items: [
      ['النظامية والأمانة والشفافية', Scales], ['محدودية الغرض', Target], ['تقليل البيانات', ArrowsIn], ['محدودية التخزين', Archive],
      ['الدقة', Crosshair], ['النزاهة والسرية', LockKey], ['المسؤولية', SealCheck],
    ],
  },
  's-4.14': {
    icon: FileText,
    terms: ['داما السعودية DAMA'],
    keys: ['استرشادي'],
  },

  // ───────── الفصل الخامس ─────────
  's-5.1': {
    icon: Buildings,
    terms: ['الأمن المادي Physical Security'],
    keys: ['الأصول المادية والأشخاص والممتلكات', 'خلق بيئة آمنة'],
    items: [['الأحداث', Fire], ['المكونات الستة', SquaresFour], ['المعايير الثلاثة', Certificate]],
  },
  's-5.2': {
    icon: Barricade,
    keys: ['لردع', 'وقائي', 'يتجنب المتسللون', 'الطوابق السفلية'],
    items: [['الأبواب', Door], ['النوافذ', FrameCorners], ['الأسوار', Barricade], ['الأسلاك الشائكة', LinkBreak], ['التكامل', PuzzlePiece]],
  },
  's-5.3': {
    icon: VideoCamera,
    art: { kind: 'cameras' },
    keys: ['لرصد وتسجيل'],
    items: [
      ['كاميرات CCTV', VideoCamera], ['شاشات', Monitor], ['أجهزة التحكم', Sliders], ['البرمجيات', Code],
      ['الدقة', Eye], ['الرؤية الليلية', Moon], ['التسجيل', Record], ['الاتصال الشبكي', WifiHigh],
      ['الممرات', Ruler], ['المداخل', DoorOpen], ['مواقف السيارات', Car], ['الأماكن المحيطة', Compass], ['الارتفاع', ArrowsVertical],
    ],
  },
  's-5.4': {
    icon: Siren,
    keys: ['برمجيات تحليل'],
    items: [['السلكي', PlugsConnected], ['اللاسلكي', WifiHigh], ['بالفيديو', VideoCamera]],
  },
  's-5.5': {
    icon: UserFocus,
    terms: ['الحراسة Guarding', 'الفحص الأمني Security Screening'],
    keys: ['مرئي يردع', 'قبل دخول', 'للمناطق العمياء'],
    items: [
      ['الحراسة', Binoculars], ['الفحص الأمني', Scan],
      ['تحديد المواقع', MapPin], ['توزيع الحراس', Ruler], ['إجراءات الفحص', MagnifyingGlass], ['تحليل المناطق', EyeSlash],
    ],
  },
  's-5.6': {
    icon: Fingerprint,
    keys: ['تغيير الأقفال عند فقدان', 'أكثر الأساليب أمانًا', 'إلغاء تفعيل'],
    items: [['المفاتيح التقليدية', Key], ['البصمة', Fingerprint], ['قزحية العين', Eye], ['التعرف على اليد', HandPalm], ['الرقم السري', Password], ['بطاقات الدخول', IdentificationCard]],
  },
  's-5.7': {
    icon: Thermometer,
    keys: ['مركز البيانات'],
    items: [['درجة الحرارة', Thermometer], ['الرطوبة', Drop], ['جودة الهواء', Wind]],
  },
  's-5.8': {
    icon: Certificate,
    terms: ['الهيئة الوطنية للأمن السيبراني NCA'],
    keys: ['السرية والسلامة والتوافر'],
  },
  's-5.9': {
    icon: BuildingOffice,
    keys: ['فور حدوثها', 'مرة سنويًا على الأقل', 'غير النشطة', 'شخصيًا'],
    items: [['الهدف', Target], ['المخاطر', Warning], ['الإجراءات', ListChecks]],
  },
  's-5.10': {
    icon: Plant,
    terms: ['UPS'],
    keys: ['تكييف · التحكم بالرطوبة · كشف الحرائق · إخماد الحرائق'],
    items: [['الهدف', Target], ['المخاطر', Warning], ['الإجراءات', ListChecks]],
  },
  's-5.11': {
    icon: Trash,
    keys: ['نهاية عمرها الافتراضي'],
    items: [['الهدف', Target], ['المخاطر', Warning], ['الإجراءات', ListChecks]],
  },

  // ───────── الفصل السادس ─────────
  's-6.1': {
    icon: Toolbox,
    terms: ['الهيئة الوطنية للأمن السيبراني NCA'],
    keys: ['أجهزتك أو حساباتك أو بياناتك'],
    steps: [[Fingerprint, Password, Sliders, ChatCenteredDots, LinkSimple, DownloadSimple, CloudArrowUp]],
  },
  's-6.2': {
    icon: DeviceMobile,
    keys: ['ورمز تحقق من ستة أرقام'],
    items: [['الثنائية', Password], ['متعددة العوامل', Fingerprint]],
    steps: [[DeviceMobile, Laptop, Globe]],
  },
  's-6.3': {
    icon: Password,
    keys: ['التعقيد', 'تمامًا'],
    items: [['استخدم MFA', Fingerprint], ['دمج', TextAa], ['ثمانية أحرف', Ruler], ['عبارة مختصرة', Quotes], ['تغييرها', ArrowsClockwise]],
  },
  's-6.4': {
    icon: Sliders,
    switches: true,
    keys: ['من يصل إلى ملفك الشخصي'],
    items: [
      ['1.', SignIn], ['2.', Wall], ['3.', DownloadSimple], ['4.', AppWindow], ['5.', Fingerprint], ['6.', CloudArrowUp], ['7.', MapPin], ['8.', LockKey], ['9.', Bell],
    ],
  },
  's-6.5': {
    icon: ChatCenteredDots,
    terms: ['OTP (One-Time Password)'],
    keys: ['بريدك أو رقمك المسجل', 'لا تطلب رمز OTP', 'الضرورية فقط'],
    items: [['المكالمات المشبوهة', PhoneCall], ['الروابط المشبوهة', LinkBreak], ['تجنب التطبيقات', Prohibit], ['تحقق من المصدر', MagnifyingGlass]],
  },
  's-6.6': {
    icon: LinkSimple,
    keys: ['https://'],
    items: [['القفل الآمن', LockSimple], ['HTTP Secure', ShieldCheck], ['URL Checker', MagnifyingGlass]],
  },
  's-6.7': {
    icon: DownloadSimple,
    terms: ['التحديث Update'],
    keys: ['الغير صار يعرف الثغرة'],
  },
  's-6.8': {
    icon: CloudArrowUp,
    keys: ['منفصلة', 'فقط إلى انقطاع مؤقت', 'موقع خارجي', 'غير متصل بالإنترنت أو شبكة الربط الحكومية'],
    items: [
      ['الخطة تحدد', CalendarCheck], ['الفوائد', ThumbsUp], ['استراتيجية 3-2-1', Copy],
      ['جدار دفاع', ShieldCheck], ['معالجة المشكلات', Wrench], ['شبكة أمان', Umbrella],
    ],
  },
  's-6.9': {
    icon: DeviceMobile,
    keys: ['خارج المتجر', 'حذف البيانات عن بُعد', 'فقدان الجهاز'],
  },
  's-6.10': {
    icon: Password,
    keys: ['موحدة', '12 خانة أو أكثر'],
  },
  's-6.11': {
    icon: FishSimple,
    keys: ['مضطر', 'تتوقع', 'غير معتاد', 'استعجالًا أو تخويفًا', 'حتى مع من تعرفهم وتثق بهم'],
  },
  's-6.12': {
    icon: BookOpen,
    terms: ['دليل التوعية السيبرانية لحماية حسابات التواصل الاجتماعي'],
    keys: ['تأمين واستعادة'],
  },

  // ───────── الفصل السابع ─────────
  's-7.1': {
    icon: Compass,
  },
  's-7.2': {
    icon: Books,
    ladder: [0],
    items: [
      ['الحدث الطارئ', Lightning], ['التهديدات', Warning], ['الأخطار', CloudRain], ['المخاطر', Percent], ['الصمود', Shield],
      ['الأزمة', Fire], ['الكارثة', Tornado], ['سجل المخاطر', Notebook], ['مالك الخطر', UserCircleGear],
    ],
    steps: [[Lightning, Fire, Tornado]],
  },
  's-7.3': {
    icon: Percent,
    keys: ['التماس كهربائي بسبب الأمطار', 'الثغرات الأمنية، والتهديدات التقنية، والتأثير المحتمل'],
  },
  's-7.4': {
    icon: ShieldCheck,
    items: [
      ['حماية الأصول', Vault], ['تجنب الخسائر', Coins], ['تحسين اتخاذ القرار', Lightbulb], ['زيادة الوعي', Megaphone],
      ['الامتثال للمعايير', Gavel], ['تعزيز الاستمرارية', ArrowsClockwise], ['تحسين السمعة', Star], ['تخفيف الضغط النفسي', Heart],
    ],
  },
  's-7.5': {
    icon: FlowArrow,
    keys: ['الاحتمالية والتأثير', 'يمتد تحت المراحل الأربع كلها'],
    steps: [[Compass, MagnifyingGlass, Wrench, Notebook, ChatsCircle]],
  },
  's-7.6': {
    icon: Bank,
    keys: ['السياسات والإجراءات والأطر والأدلة', 'من الإدارة العليا إلى الموظفين'],
    items: [['1.', Scroll], ['2.', Users], ['3.', Crown], ['4.', Eye]],
  },
  's-7.7': {
    icon: Stack,
    items: [['السياسة', Scroll], ['المعيار', Ruler], ['الإجراء', ListNumbers], ['الدليل', Lightbulb], ['خط الأساس', ArrowLineDown]],
    steps: [[Scroll, Ruler, ListNumbers, Lightbulb, ArrowLineDown]],
  },
  's-7.8': {
    icon: Pulse,
    steps: [[Binoculars, ShieldCheck, Package, Siren, FirstAid, ArrowsClockwise]],
  },
  's-7.9': {
    icon: ChartBar,
    terms: ['ISO 31000'],
    items: [['1.', SquaresFour], ['2.', GitBranch], ['3.', Calculator], ['4.', ChatsCircle], ['5.', GridFour], ['6.', Certificate]],
  },
  's-7.10': {
    icon: GridFour,
    art: { kind: 'matrix' },
  },
  's-7.11': {
    icon: Lifebuoy,
    steps: [[Siren, ArrowCounterClockwise, ChatsCircle]],
  },
  's-7.12': {
    icon: Gauge,
    keys: ['كلما قل الرقم كان أفضل'],
  },
  's-7.13': {
    icon: Files,
    items: [['سجل المخاطر', Notebook], ['سجل مخاطر الأمن السيبراني', Table], ['نموذج', FileText]],
  },
  's-7.14': {
    icon: Siren,
    items: [
      ['الوصف', Info], ['المصدر', ArrowSquareIn], ['الأثر', Warning], ['الاحتمالية', Percent], ['الخطورة', Gauge],
      ['إدارة المخاطر', ShieldCheck], ['إدارة الطوارئ', Siren], ['استمرارية الأعمال', ArrowsClockwise],
    ],
  },
}

export const annOf = (sectionId: string): SectionAnn | undefined => ANNOTATIONS[sectionId]

export const chapterOfSection = (sectionId: string) => Number(sectionId.slice(2).split('.')[0])

/** كلمات الكشاف البنفسجي (التعديل 3): الكلمات المميزة لأقسام فصل، دون أسماء أقسامها */
export function uvWords(ch: number): { id: string; word: string }[] {
  const out: { id: string; word: string }[] = []
  for (const [id, a] of Object.entries(ANNOTATIONS)) {
    if (chapterOfSection(id) !== ch) continue
    for (const w of a.keys ?? []) out.push({ id, word: w })
    for (const [, d] of a.drawings ?? []) out.push({ id, word: d.key })
  }
  return out
}
