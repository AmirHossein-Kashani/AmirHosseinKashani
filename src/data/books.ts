export type NoteLang = 'en' | 'fa'

/** A plain line, or a line with a bolded lead-in ("First person: …"). */
export type NoteItem = string | { label: string; text: string }

export type NoteBlock =
  | { kind: 'text'; text: string }
  | { kind: 'bullets'; items: NoteItem[] }
  | { kind: 'steps'; items: NoteItem[] }

export type NoteSection = {
  heading: string
  blocks: NoteBlock[]
}

export type BookNotes = {
  title: string
  byline: string
  sections: NoteSection[]
}

export type Book = {
  id: string
  title: string
  subtitle?: string
  author: string
  cover: string
  /** Notes may exist in English, Persian, or both. English is shown first. */
  notes?: Partial<Record<NoteLang, BookNotes>>
}

export const noteLangLabel: Record<NoteLang, string> = {
  en: 'English',
  fa: 'فارسی',
}

/** Languages a book has notes in, English first. */
export function noteLangs(book: Book): NoteLang[] {
  return (['en', 'fa'] as const).filter((lang) => book.notes?.[lang])
}

export const books: Book[] = [
  {
    id: 'think-like-ferguson',
    title: 'How to Think Like Sir Alex Ferguson',
    subtitle: 'The Business of Winning and Managing Success',
    author: 'Damian Hughes',
    cover: '/books/think-like-ferguson.jpg',
    notes: {
      en: {
        title: 'Notes on How to Think Like Sir Alex Ferguson',
        byline: 'By Damian Hughes',
        sections: [
          {
            heading: 'Mindset and Dealing with Change',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'What leads to victory is our mindset and mental perception.',
                  'Successful people distinguish themselves by how they deal with failure and respond to their mistakes.',
                  'It is important to have a clear vision of your future.',
                  'When going through a particularly difficult period, it is natural to experience challenges and pressure.',
                  'When the pressure of dealing with change begins to build and you feel hopeless, maintaining a balanced perspective is essential.',
                  'This goes beyond simply maintaining a work–life balance.',
                  'Control what you can control.',
                ],
              },
            ],
          },
          {
            heading: 'Goal Setting',
            blocks: [
              {
                kind: 'text',
                text: 'When choosing your goals, consider their impact on your mental state and remain resilient in the face of setbacks and shortcomings.',
              },
              { kind: 'text', text: 'Characteristics of effective goals:' },
              {
                kind: 'steps',
                items: [
                  { label: 'First person', text: 'Express your goals from your own perspective.' },
                  {
                    label: 'Present tense',
                    text: 'Imagine that you have already achieved your goals.',
                  },
                  { label: 'Specific', text: 'Make your goals clear and precise.' },
                  {
                    label: 'Emotional',
                    text: 'Words alone are not enough. Your goals should resonate with you and evoke an emotional response.',
                  },
                  { label: 'Non-comparative', text: 'Your goals are for you, not for others.' },
                  {
                    label: 'Written',
                    text: 'Write down your goals so that they remain memorable.',
                  },
                ],
              },
              { kind: 'text', text: 'Review your goals regularly.' },
            ],
          },
          {
            heading: 'Building Self-Confidence',
            blocks: [
              { kind: 'text', text: 'Four techniques for improving self-confidence:' },
              {
                kind: 'steps',
                items: [
                  {
                    label: 'Confidence Peak Chart',
                    text: 'Draw mountain peaks and record your life achievements on them.',
                  },
                  {
                    label: 'Positive Self-Talk',
                    text: 'Speak positively to yourself and avoid unnecessary negative expressions.',
                  },
                  {
                    label: 'Thought Stopping',
                    text: 'Interrupt negative thought patterns during your internal dialogue.',
                  },
                  {
                    label: 'Physical Appearance and Body Language',
                    text: 'Your outward appearance is connected to your internal state, including the way you dress.',
                  },
                ],
              },
            ],
          },
          {
            heading: 'Focus and Managing Distractions',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'If you can concentrate and give your full attention to the game itself, consistency in performance will follow.',
                  'Identify your sources of distraction and try to control them.',
                  'Appreciate the enjoyable moments in your life, such as listening to a song or looking at a beautiful landscape.',
                  'Spend part of your day appreciating these small pleasures.',
                ],
              },
            ],
          },
          {
            heading: 'Learning, Failure, and Mistakes',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'Use your past as a source of lessons rather than a burden on your shoulders.',
                  'According to a study of 41 Nobel Prize winners mentioned in the notes, one common characteristic was openness to different opinions and perspectives.',
                  'Do not view mistakes merely as failures; treat them as opportunities to learn.',
                  'Lessons will be repeated until they are learned.',
                  'When your actions and behavior change, you will know that you have learned the lesson.',
                ],
              },
            ],
          },
          {
            heading: 'Psychological Safety and Freedom',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'Create an environment in which people are not afraid of making mistakes.',
                  'Such an environment allows individuals to perform their tasks with greater freedom and self-confidence.',
                  'Be receptive to different perspectives.',
                ],
              },
            ],
          },
          {
            heading: 'Managing Pressure and Enjoying the Journey',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  {
                    label: "William Shakespeare's idea",
                    text: 'Nothing is inherently good or bad; our thinking determines how we perceive it.',
                  },
                  'Smiling and humor can serve as an antidote to the effects of pressure.',
                  'Enjoy the journey without becoming overwhelmed by pressure.',
                ],
              },
            ],
          },
        ],
      },
      fa: {
        title: 'یادداشت‌های کتاب «مثل الکس فرگوسن فکر کن»',
        byline: 'How to Think Like Sir Alex Ferguson — Damian Hughes',
        sections: [
          {
            heading: 'نگرش ذهنی و مواجهه با تغییر',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'آنچه باعث پیروزی می‌شود، برداشت و نگرش ذهنی ماست.',
                  'تفاوت افراد موفق با دیگران، در نحوه تعامل آن‌ها با شکست‌ها و چگونگی مواجهه با اشتباهاتشان است.',
                  'مهم است که تصویری واضح از آینده خود داشته باشیم.',
                  'وقتی در حال عبور از مرحله‌ای هستید که دشواری ویژه‌ای دارد، طبیعی است که گرفتار چالش‌ها و فشارهای ناشی از آن شوید.',
                  'هنگامی که فشار ناشی از رویارویی با تغییر در حال شکل گرفتن است و هیچ امیدی ندارید، حفظ نگرش متعادل بسیار مهم است.',
                  'این موضوع فراتر از برقراری تعادل میان کار و زندگی است.',
                  'آنچه را که کنترل‌شدنی است، کنترل کنید.',
                ],
              },
            ],
          },
          {
            heading: 'هدف‌گذاری',
            blocks: [
              {
                kind: 'text',
                text: 'در انتخاب اهداف، تأثیر آن‌ها بر وضعیت ذهنی خود را در نظر بگیرید و در برابر کاستی‌ها و ناکامی‌ها مقاوم باشید.',
              },
              { kind: 'text', text: 'ویژگی‌های یک هدف مناسب:' },
              {
                kind: 'steps',
                items: [
                  { label: 'اول‌شخص باشد', text: 'هدف را از زبان خودتان بیان کنید.' },
                  { label: 'در زمان حال باشد', text: 'فرض کنید که به آن هدف رسیده‌اید.' },
                  { label: 'دقیق باشد', text: 'هدف باید مشخص و روشن باشد.' },
                  {
                    label: 'عاطفی باشد',
                    text: 'صرفاً کلمات مهم نیستند؛ هدف باید درون شما را جذب کند و عواطفتان را برانگیزد.',
                  },
                  { label: 'مقایسه نکنید', text: 'هدف برای خود شماست، نه دیگران.' },
                  { label: 'مکتوب باشد', text: 'هدف را بنویسید تا ماندگار شود.' },
                ],
              },
              { kind: 'text', text: 'همواره اهداف خود را مرور کنید.' },
            ],
          },
          {
            heading: 'افزایش اعتماد به نفس',
            blocks: [
              { kind: 'text', text: 'چهار راهکار برای افزایش اعتماد به نفس:' },
              {
                kind: 'steps',
                items: [
                  {
                    label: 'رسم قله‌های اعتماد به نفس (Confidence Peak Chart)',
                    text: 'دستاوردهای زندگی خود را بر روی قله‌ها ثبت کنید.',
                  },
                  {
                    label: 'مثبت صحبت کردن با خود (Positive Self-Talk)',
                    text: 'از افعال و عبارات منفی بی‌دلیل استفاده نکنید.',
                  },
                  {
                    label: 'توقف افکار منفی (Thought Stopping)',
                    text: 'هنگام صحبت کردن با خود، جریان افکار منفی را متوقف کنید.',
                  },
                  {
                    label: 'توجه به ظاهر و زبان بدن',
                    text: 'ظاهر بیرونی با وضعیت درونی انسان ارتباط دارد؛ برای مثال، نحوه لباس پوشیدن.',
                  },
                ],
              },
            ],
          },
          {
            heading: 'تمرکز و مدیریت حواس‌پرتی',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'اگر بتوانید تمرکز کنید و تمام حواستان به خود بازی باشد، ثبات در عملکرد نیز به دنبال آن خواهد آمد.',
                  'عوامل حواس‌پرتی را شناسایی کنید و سعی کنید آن‌ها را کنترل کنید.',
                  'از لحظه‌های برجسته و لذت‌بخش زندگی بهره ببرید؛ مانند گوش دادن به یک آهنگ یا دیدن یک منظره زیبا.',
                  'بخشی از روز را با توجه به این لذت‌های کوچک سپری کنید.',
                ],
              },
            ],
          },
          {
            heading: 'یادگیری، شکست و اشتباهات',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'از گذشته برای درس گرفتن استفاده کنید، نه اینکه آن را به باری بر روی دوش خود تبدیل کنید.',
                  'در یک بررسی از ۴۱ برنده جایزه نوبل، یکی از ویژگی‌های مشترک، پذیرای دیدگاه‌ها و آرای مختلف بودن بود.',
                  'هیچ اشتباهی را صرفاً یک شکست ندانید؛ آن را فرصتی برای یادگیری ببینید.',
                  'درس‌ها تا زمانی که آن‌ها را یاد نگرفته باشید، تکرار می‌شوند.',
                  'هنگامی که اعمال و رفتارتان تغییر کند، خواهید فهمید که درس خود را آموخته‌اید.',
                ],
              },
            ],
          },
          {
            heading: 'امنیت روانی و آزادی عمل',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  'محیطی ایجاد کنید که افراد در آن نگران اشتباه کردن نباشند.',
                  'چنین محیطی به افراد اجازه می‌دهد با آزادی و اعتماد به نفس بیشتری کارشان را انجام دهند.',
                  'پذیرای دیدگاه‌های متفاوت باشید.',
                ],
              },
            ],
          },
          {
            heading: 'مدیریت فشار و لذت بردن از مسیر',
            blocks: [
              {
                kind: 'bullets',
                items: [
                  {
                    label: 'ویلیام شکسپیر',
                    text: 'هیچ چیز ذاتاً خوب یا بد نیست؛ آنچه خوبی و بدی را می‌سازد، طرز فکر ماست.',
                  },
                  'لبخند زدن و شوخ‌طبعی می‌تواند پادزهری برای خنثی کردن آثار فشار باشد.',
                  'از مسیر لذت ببرید و خود را بیش از اندازه درگیر فشار نکنید.',
                ],
              },
            ],
          },
        ],
      },
    },
  },
  {
    id: '25-principles-of-success',
    title: 'The 25 Principles of Success',
    subtitle: 'How to Get from Where You Are to Where You Want to Be',
    author: 'Jack Canfield',
    cover: '/books/25-principles-of-success.jpg',
  },
  {
    id: '7-habits',
    title: 'The 7 Habits of Highly Effective People',
    subtitle: 'Powerful Lessons in Personal Change',
    author: 'Stephen R. Covey',
    cover: '/books/7-habits.jpg',
  },
  {
    id: 'art-of-thinking-clearly',
    title: 'The Art of Thinking Clearly',
    author: 'Rolf Dobelli',
    cover: '/books/art-of-thinking-clearly.jpg',
  },
  {
    id: 'making-of-a-manager',
    title: 'The Making of a Manager',
    subtitle: 'What to Do When Everyone Looks to You',
    author: 'Julie Zhuo',
    cover: '/books/making-of-a-manager.jpg',
  },
  {
    id: 'atomic-habits',
    title: 'Atomic Habits',
    subtitle: 'An Easy & Proven Way to Build Good Habits & Break Bad Ones',
    author: 'James Clear',
    cover: '/books/atomic-habits.jpg',
  },
  {
    id: 'the-little-prince',
    title: 'The Little Prince',
    author: 'Antoine de Saint-Exupéry',
    cover: '/books/the-little-prince.jpg',
  },
  {
    id: 'animal-farm',
    title: 'Animal Farm',
    author: 'George Orwell',
    cover: '/books/animal-farm.jpg',
  },
  {
    id: '1984',
    title: '1984',
    author: 'George Orwell',
    cover: '/books/1984.jpg',
  },
  {
    id: 'rich-dad-poor-dad',
    title: 'Rich Dad Poor Dad',
    subtitle: 'What the Rich Teach Their Kids About Money That the Poor and Middle Class Do Not!',
    author: 'Robert T. Kiyosaki',
    cover: '/books/rich-dad-poor-dad.jpg',
  },
]
