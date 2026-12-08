// لغة الحبر (التعديل 2): لكل قسم كلماته وأنواعها وأيقوناته. لا يغيّر نص content/ شيئًا؛
// يحدد فقط كيف تُرسم كلمات موجودة. اختيرت يدويًا قسمًا قسمًا (لا «كل غامق مصطلح»).
// الأرقام تُكتشف وحدها، و«مثال:» يبدأ خط اليد الأخضر، و[مذاكرة] يطوّق كلماته الغامقة.
import type { Icon } from '@phosphor-icons/react'
import {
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
}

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
