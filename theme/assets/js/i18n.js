/**
 * Language switch (فارسی ⇄ English) for the whole site — works the same on the Node site and the WordPress theme.
 * Persian is the source language (server-rendered). When English is chosen (#nexvLangBtn), every text node and
 * label is translated in the browser from the dictionary below, the page turns LTR and digits become Latin.
 * Text added later by scripts (toasts, cart, filters) is translated too, through a MutationObserver.
 * Unknown text (e.g. a product the shop owner adds later in WordPress) simply stays Persian.
 */
(function () {
  'use strict';
  var KEY = 'smr-lang';
  var root = document.documentElement;
  var lang = 'fa';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'fa'; } catch (e) { /* default */ }

  /* ---------- Dictionary (Persian → English) ---------- */
  var D = {
    // Shell
    'پرش به محتوای اصلی': 'Skip to main content',
    'تماس با ما:': 'Call us:',
    'پیام در واتساپ': 'WhatsApp',
    'اینستاگرام': 'Instagram',
    'تلگرام': 'Telegram',
    'آدرس ما': 'Our address',
    'دستیار هوشمند سامیران': 'Samiran smart assistant',
    'عکس اتاقت را بفرست و مبل را همان‌جا ببین': 'Send a photo of your room and see the sofa right there',
    'دسترسی سریع به دستیار هوشمند': 'Quick access to the smart assistant',
    'ناوبری اصلی': 'Main navigation',
    'حساب': 'Account', 'حساب کاربری': 'My account', 'حالت نمایش': 'Display mode', 'روشن': 'Light', 'تیره': 'Dark', 'سلام': 'Hello', 'کالا': 'items',
    'سلام، خوش آمدید': 'Hello, welcome',
    'سفارش': 'Orders', 'اطلاعات ارسال': 'Shipping details', 'کاربری': 'details',
    'برای پیگیری سفارش‌ها و ذخیره نشانی روی همه دستگاه‌ها، با گوگل وارد شوید.': 'Sign in with Google to track orders and keep your address on every device.', 'خروج': 'Sign out', 'ورود یا ثبت‌نام با یک کلیک': 'Sign in or sign up in one click', 'پیگیری وضعیت سفارش‌ها': 'Track your order status', 'نشانی ذخیره‌شده برای خرید سریع‌تر': 'Saved address for faster checkout', 'دسترسی از هر دستگاه، بدون رمز عبور': 'Access from any device, no password', 'در جریان': 'In progress', 'مجموع خرید (تومان)': 'Total spent (Toman)', 'کد پستی': 'Postal code', 'پاک کردن از این دستگاه': 'Clear from this device', 'دیدن محصولات': 'Browse products', 'ورود با گوگل به‌زودی فعال می‌شود. فعلاً اطلاعات شما روی همین دستگاه ذخیره می‌شود.': 'Google sign-in is coming soon. For now your details are saved on this device.', 'بارگذاری ورود با گوگل ناموفق بود؛ اگر در ایران هستید ممکن است به فیلترشکن نیاز باشد.': 'Google sign-in could not load; in Iran you may need a VPN.', 'در حال ورود…': 'Signing in…', 'ورود ناموفق بود. لطفاً دوباره تلاش کنید.': 'Sign-in failed. Please try again.', 'با موفقیت وارد شدید.': 'Signed in successfully.', 'از حساب خارج شدید.': 'You have signed out.', 'ارتباط برقرار نشد. دوباره تلاش کنید.': 'Connection failed. Try again.', 'ذخیره نشد.': 'Not saved.', 'در انتظار تماس': 'Awaiting call', 'تأیید شده': 'Confirmed', 'ارسال شده': 'Shipped', 'تحویل شده': 'Delivered', 'لغو شده': 'Canceled', 'کد پستی باید ۱۰ رقم باشد.': 'Postal code must be 10 digits.', 'ابتدا وارد حساب شوید.': 'Please sign in first.', 'میانبرهای حساب': 'Account shortcuts', 'پیگیری سفارش و پشتیبانی': 'Order tracking & support',
    'اطلاعات و سفارش‌های شما فقط روی همین دستگاه نگه‌داری می‌شود تا خرید بعدی سریع‌تر باشد.': 'Your details and orders are kept only on this device so your next purchase is faster.',
    'اطلاعات من': 'My details', 'ذخیره اطلاعات': 'Save details', 'پاک کردن از این دستگاه': 'Clear from this device',
    'سفارش‌های من': 'My orders', 'هنوز سفارشی ثبت نکرده‌اید.': 'You have not placed any orders yet.',
    'میانبرهای حساب': 'Account shortcuts', 'همه محصولات': 'All products', 'پیگیری سفارش و پشتیبانی': 'Order tracking & support',
    'اطلاعات ارسال و سفارش‌های شما در گالری سامیران.': 'Your shipping details and orders at Samiran Gallery.',
    'اطلاعات ذخیره شد؛ در تسویه‌حساب خودکار پر می‌شود.': 'Saved; it will be filled in automatically at checkout.',
    'اطلاعات از این دستگاه پاک شد.': 'Details cleared from this device.',
    'خانه': 'Home', 'محصولات': 'Products', 'دستیار': 'Assistant', 'دسته‌ها': 'Categories', 'سبد': 'Cart',
    'جستجو': 'Search', 'بستن جستجو': 'Close search', 'جستجوی مبل، تخت، رنگ…': 'Search sofas, beds, colours…',
    'افزودن عکس اتاق': 'Add a room photo', 'دوربین': 'Camera', 'گالری': 'Gallery', 'فایل‌ها': 'Files',
    'جستجوی محصول': 'Search products', 'بستن': 'Close',
    'فروشگاه': 'Shop', 'دستیار هوشمند': 'Smart assistant', 'سبد خرید': 'Cart', 'سامیران': 'Samiran',
    'سامیران | SAMIRAN': 'Samiran | SAMIRAN', 'درباره ما': 'About us', 'تماس با ما': 'Contact us', 'ارتباط': 'Contact',
    'واتس‌اپ': 'WhatsApp', 'مسیریابی': 'Directions',
    'خانه‌ای گرم، با مبلمانی که سال‌ها همراهتان می‌ماند': 'A warm home, with furniture that stays with you for years',
    'نشانی گالری سامیران': 'Samiran gallery address', 'کپی آدرس': 'Copy address', 'مسیریابی با نشان': 'Directions with Neshan',
    'آدرس کپی شد.': 'Address copied.', 'کپی انجام نشد؛ لطفاً آدرس را دستی انتخاب کنید.': 'Copy failed — please select the address manually.',
    'تهران، کیلومتر ۱۵ جاده خاوران، منطقه صنعتی خاتون‌آباد': 'Khatunabad Industrial Zone, Km 15 Khavaran Road, Tehran',
    'کیلومتر ۱۵ جاده خاوران، خاتون‌آباد': 'Km 15 Khavaran Road, Khatunabad',
    'شنبه تا چهارشنبه': 'Saturday to Wednesday', 'پنجشنبه': 'Thursday', 'جمعه': 'Friday', 'تعطیل': 'Closed',
    'سامیران | SAMIRAN — صفحه اصلی': 'Samiran | SAMIRAN — Home',
    'تغییر زبان به انگلیسی': 'Switch language to English', 'تغییر زبان به فارسی': 'Switch language to Persian',
    'تغییر تم رنگی': 'Change colour theme', 'تم رنگی': 'Colour theme',
    'کرم کلاسیک': 'Classic cream', 'زیتونی': 'Olive', 'گلبهی': 'Blush', 'شب': 'Night',
    'تم «کرم کلاسیک» فعال شد.': 'Classic cream theme on.', 'تم «زیتونی» فعال شد.': 'Olive theme on.',
    'تم «گلبهی» فعال شد.': 'Blush theme on.', 'تم «شب» فعال شد.': 'Night theme on.',
    'اعتبار عکس‌ها': 'Photo credits',
    'س': 'S', 'قبل از خرید، ببین': 'Before you buy, see it',
    'به‌زودی محصولات این دسته اضافه می‌شوند': 'Products in this category are coming soon',
    'یک عکس از اتاقت بفرست، محصول را انتخاب کن و دستیار هوشمند سامیران آن را با نور و زاویه درست در همان فضا می‌چیند. رنگ و جای مبل را عوض کن، تصویر را دانلود کن و از همان‌جا سفارش بده.': 'Send a photo of your room, choose a product, and Samiran’s smart assistant places it in that space with the right light and angle. Change the colour and spot, download the image and order right there.',
    'سامیران از یک کارگاه کوچک نجاری شروع شد؛ با این باور که مبلمان خوب باید سال‌ها بماند، راحت باشد و خانه را گرم‌تر کند. امروز هم همان دقت را در انتخاب چوب، فوم و پارچه حفظ کرده‌ایم.': 'Samiran began as a small carpentry workshop, believing good furniture should last for years, be comfortable and make a home warmer. Today we keep the same care in choosing wood, foam and fabric.',
    'عکس شما فقط برای ساخت همین تصویر به سرویس هوش مصنوعی OpenAI ارسال می‌شود و روی سرور ما ذخیره نمی‌شود. لطفاً از عکس‌هایی که چهره افراد یا اطلاعات شخصی در آن‌هاست استفاده نکنید.': 'Your photo is sent to the OpenAI service only to create this image and is not stored on our server. Please avoid photos showing people’s faces or personal information.',
    // Home
    'مبلمان و تخت‌خواب · ساخت ایران': 'Furniture & beds · Made in Iran',
    'گالری سامیران؛ فروش آنلاین مبل راحتی، تخت‌خواب، میز، صندلی و دکوراسیون با طراحی کلاسیک گرم و مینیمال، ساخت ایران با ضمانت کیفیت.': 'Samiran Gallery — sofas, beds, tables, chairs and décor online. Warm classic and minimal design, made in Iran with a quality guarantee.',
    'دیدن محصولات': 'View products', 'امتحان در خانه من': 'Try it in my home',
    'ارسال به سراسر ایران': 'Delivery across Iran', 'تا ۵ سال ضمانت': 'Up to 5-year warranty', 'چوب و پارچه مرغوب': 'Quality wood & fabric',
    'پیشنهاد فصل': 'Pick of the season', 'همه دسته‌ها': 'All categories', 'منتخب سامیران': 'Samiran picks', 'همه محصولات': 'All products',
    'قیمت قبلی': 'Previous price',
    '۱': '1', '۲': '2', '۳': '3',
    'عکس اتاق را آپلود کن': 'Upload a photo of the room', 'محصول و رنگ را انتخاب کن': 'Pick the product and colour',
    'نتیجه را ببین و سفارش بده': 'See the result and order', 'شروع کن': 'Get started', 'عکس شما': 'Your photo',
    'یک عکس از اتاقت بفرست، محصول را انتخاب کن و دستیار هوشمند سامیران آن را با نور و زاویه درست در همان فضا می‌چیند. رنگ و جای مبل را قبل از خرید ببین.': 'Send a photo of your room, choose a product, and Samiran’s smart assistant places it there with the right light and angle. See the colour and the spot before you buy.',
    'چرا سامیران': 'Why Samiran',
    'ساخت دقیق': 'Careful craft', 'اسکلت از چوب خشک‌شده و دوخت‌های دستی؛ هر قطعه پیش از ارسال بازبینی می‌شود.': 'Kiln-dried wood frames and hand stitching; every piece is inspected before it ships.',
    'ضمانت واقعی': 'A real warranty', 'تا پنج سال ضمانت اسکلت و خدمات پس از فروش در تمام شهرها.': 'Up to five years on the frame, with after-sales service in every city.',
    'ارسال و نصب': 'Delivery & setup', 'ارسال ایمن و نصب رایگان در تهران؛ ارسال به سراسر ایران با بسته‌بندی چندلایه.': 'Safe delivery and free setup in Tehran; nationwide delivery in multi-layer packaging.',
    'گالری ما': 'Our gallery',
    'نمایش سه‌بعدی': '3D showcase', 'محصولات را بچرخانید': 'Spin through the collection',
    'بکشید تا بچرخد؛ روی هر محصول بزنید تا باز شود.': 'Drag to spin; tap any product to open it.',
    'گالری سه‌بعدی محصولات': '3D product gallery', 'چرخش به چپ': 'Spin left', 'چرخش به راست': 'Spin right',
    // Categories
    'مبل راحتی': 'Sofas', 'تخت‌خواب': 'Beds', 'میز': 'Tables', 'صندلی و مبل تک': 'Chairs & armchairs',
    'کمد و کنسول': 'Storage & consoles', 'روشنایی و دکور': 'Lighting & décor', 'دسته‌بندی‌ها': 'Categories',
    'دسته‌بندی': 'Category', 'دسته‌های دیگر': 'Other categories', 'فهرست دسته‌بندی‌ها': 'Category list',
    'از نشیمن تا اتاق خواب؛ دسته مورد نظرتان را انتخاب کنید.': 'From living room to bedroom — choose a category.',
    'مبل‌های راحتی سه‌نفره، دونفره و ال با پارچه‌های نرم و اسکلت چوبی مقاوم.': 'Three-seat, two-seat and L-shaped sofas with soft fabrics and sturdy wooden frames.',
    'تخت‌های یک‌نفره و دونفره با تاج پارچه‌ای یا چوبی، برای خوابی آرام.': 'Single and double beds with upholstered or wooden headboards, for a calm night’s sleep.',
    'میز ناهارخوری، میز جلومبلی و میز کنار مبل از چوب طبیعی.': 'Dining, coffee and side tables in natural wood.',
    'صندلی ناهارخوری و مبل تک‌نفره برای گوشه‌های دنج خانه.': 'Dining chairs and armchairs for the cosy corners of your home.',
    'کنسول، دراور و میز تلویزیون برای نظم و زیبایی بیشتر.': 'Consoles, dressers and TV stands for a tidier, lovelier home.',
    'آباژور، آینه و اکسسوری‌هایی که خانه را کامل می‌کنند.': 'Lamps, mirrors and accessories that complete a home.',
    // Product list
    'همه': 'All', 'مبل، تخت‌خواب، میز و دکور؛ جستجو کنید، فیلتر بزنید و محصول دلخواهتان را پیدا کنید.': 'Sofas, beds, tables and décor — search, filter and find the piece you love.',
    'جستجو در محصولات': 'Search products', 'جستجو در محصولات…': 'Search products…', 'محدوده قیمت': 'Price range', 'همه قیمت‌ها': 'All prices',
    'تا ۱۰ میلیون تومان': 'Up to 10M Toman', '۱۰ تا ۳۰ میلیون': '10M – 30M', '۳۰ تا ۶۰ میلیون': '30M – 60M', 'بیش از ۶۰ میلیون': 'Over 60M',
    'مرتب‌سازی': 'Sort by', 'پیشنهاد سامیران': 'Recommended', 'ارزان‌ترین': 'Lowest price', 'گران‌ترین': 'Highest price', 'جدیدترین': 'Newest',
    'نام (الفبا)': 'Name (A–Z)', 'فقط موجود': 'In stock only', 'اعمال': 'Apply', 'پاک کردن فیلترها': 'Clear filters', 'ناموجود': 'Out of stock',
    'محصولی با این مشخصات پیدا نشد': 'No products match',
    'عبارت دیگری جستجو کنید یا فیلترها را پاک کنید. می‌توانید از دستیار هوشمند هم کمک بگیرید.': 'Try another search or clear the filters. You can also ask the smart assistant.',
    'نمایش همه محصولات': 'Show all products', 'پرسیدن از دستیار': 'Ask the assistant', 'مسیر صفحه': 'Breadcrumb',
    'فهرست محصولات': 'Product list', 'جستجو و فیلتر محصولات': 'Search and filter products', 'جستجو: مبل ال، تخت چوبی…': 'Search: L-sofa, wooden bed…',
    // Cart / checkout
    'خرید': 'Shop', 'سبد خرید شما خالی است': 'Your cart is empty', 'سبد خرید شما خالی است.': 'Your cart is empty.',
    'محصولات را ببینید یا با دستیار هوشمند، مبل را در خانه خودتان امتحان کنید.': 'Browse the products, or try a sofa in your own home with the smart assistant.',
    'خلاصه سفارش': 'Order summary', 'جمع کالاها': 'Subtotal', 'هزینه ارسال': 'Shipping', 'مبلغ قابل پرداخت': 'Total to pay',
    'ادامه و تسویه‌حساب': 'Continue to checkout', 'رایگان': 'Free', 'مشاهده سبد': 'View cart', 'حذف': 'Remove',
    'تسویه‌حساب': 'Checkout', 'تسویه': 'Check', '‌حساب': 'out',
    'اطلاعات گیرنده و نشانی ارسال را وارد کنید.': 'Enter the recipient and delivery details.',
    'شنبه تا پنجشنبه': 'Saturday to Thursday', 'با هماهنگی قبلی': 'By appointment',
    'ایمیل (اختیاری)': 'Email (optional)', 'هماهنگی پرداخت با پشتیبانی': 'Payment arranged with support',
    'پس از ثبت سفارش، فروشگاه برای تأیید مبلغ و روش پرداخت با شما تماس می‌گیرد. در این مرحله مبلغی از حساب شما کسر نمی‌شود.': 'We will call to confirm the amount and payment method. You will not be charged now.',
    'اشتراک‌گذاری': 'Share', 'باز کردن تصویر، دانلود و اشتراک‌گذاری': 'View, download and share',
    'اطلاعات گیرنده': 'Recipient details', 'شهر': 'City', 'کد پستی': 'Postcode', 'نشانی کامل': 'Full address', 'توضیحات سفارش': 'Order notes',
    'روش پرداخت': 'Payment method',
    'ثبت سفارش': 'Place order', 'سفارش شما ثبت شد': 'Your order is placed', 'شماره سفارش:': 'Order number:',
    'پشتیبانی برای تأیید مبلغ، پرداخت و ارسال با شما تماس می‌گیرد.': 'Support will call to confirm pricing, payment and delivery.',
    'ادامه خرید': 'Continue shopping', '۱۰ رقم': '10 digits', 'مثلاً: طبقه سوم، آسانسور دارد': 'e.g. third floor, has a lift',
    'ثبت سفارش ناموفق بود.': 'Could not place the order.', 'شهر را وارد کنید.': 'Enter the city.', 'کد پستی باید ۱۰ رقم باشد.': 'The postcode must be 10 digits.',
    'نام را کامل وارد کنید.': 'Enter your full name.', 'نشانی را کامل‌تر بنویسید.': 'Please write a fuller address.',
    'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).': 'Mobile number is not valid (e.g. 09123456789).',
    'یک یا چند کالا ناموجود است؛ برای ادامه آن را از سبد حذف کنید.': 'One or more items are out of stock — remove them to continue.',
    'این محصول فعلاً ناموجود است.': 'This product is currently out of stock.', 'خطایی رخ داد.': 'Something went wrong.',
    // Assistant
    'مشاور': 'Advisor', 'همیشه در دسترس': 'always on hand',
    'محصول را در عکس خانه خودتان ببینید، یا درباره انتخاب مبل و چیدمان سؤال بپرسید.': 'See a product in a photo of your own home, or ask about choosing furniture and layout.',
    'گفتگو با مشاور': 'Chat with an advisor', 'عکس اتاقتان را بارگذاری کنید': 'Upload a photo of your room',
    'عکس را اینجا رها کنید یا کلیک کنید': 'Drop the photo here or click', 'JPG، PNG یا WebP — حداکثر ۸ مگابایت': 'JPG, PNG or WebP — up to 8 MB',
    'حذف عکس': 'Remove photo', 'حریم خصوصی:': 'Privacy:',
    'محصول و جزئیات را انتخاب کنید': 'Choose the product and details', 'محصول': 'Product', 'یکی از محصولات را انتخاب کنید.': 'Choose one of the products.',
    'رنگ:': 'Colour:', 'موقعیت قرارگیری': 'Placement', 'وسط تصویر': 'Centre of the photo', 'سمت راست': 'Right side', 'سمت چپ': 'Left side',
    'چسبیده به دیوار روبه‌رو': 'Against the far wall', 'گوشه اتاق': 'In the corner', 'بهترین جا را خودت انتخاب کن': 'Pick the best spot for me',
    'توضیح اضافه (اختیاری)': 'Extra notes (optional)', 'بچین در اتاق من': 'Place it in my room',
    'هر نفر روزانه تا ۱۰ تصویر می‌تواند بسازد.': 'Each person can create up to 10 images a day.', 'نتیجه': 'Result',
    'در حال چیدن محصول در اتاق شما…': 'Placing the product in your room…', 'این کار معمولاً ۱۰ تا ۳۰ ثانیه طول می‌کشد.': 'This usually takes 10–30 seconds.',
    'قبل': 'Before', 'بعد': 'After', 'دانلود تصویر': 'Download image', 'دوباره بساز': 'Generate again',
    'تغییر محصول، رنگ یا موقعیت': 'Change product, colour or placement', 'افزودن به سبد': 'Add to cart',
    'تصویر ساخته‌شده توسط هوش مصنوعی است و ممکن است با ابعاد و رنگ واقعی کمی تفاوت داشته باشد.': 'This image is AI-generated and may differ slightly from the real size and colour.',
    'نشیمن ۲۰ متری': '20 m² living room', 'تخت با باکس': 'Bed with storage', 'بودجه ۵۰ میلیون': '50M budget', 'هماهنگی رنگ': 'Colour matching',
    'پیام شما': 'Your message', 'پاسخ‌ها توسط هوش مصنوعی تولید می‌شوند؛ برای اطلاعات قطعی قیمت و موجودی با فروشگاه تماس بگیرید.': 'Answers are AI-generated; contact the shop for confirmed prices and stock.',
    'بخش‌های دستیار': 'Assistant sections', 'پیش‌نمایش عکس اتاق شما': 'Preview of your room photo', 'مثلاً: مبل را کمی دورتر از پنجره بگذار': 'e.g. put the sofa a little away from the window',
    'عکس اصلی اتاق شما': 'Your original room photo', 'اتاق شما با محصول انتخاب‌شده': 'Your room with the chosen product',
    'گفتگو با دستیار': 'Chat with the assistant', 'سؤالتان را بنویسید…': 'Type your question…', 'ارسال پیام': 'Send message',
    'در حال بررسی عکس اتاق شما…': 'Looking at your room photo…', 'در حال پیدا کردن بهترین جا…': 'Finding the best spot…',
    'در حال چیدن محصول در اتاق…': 'Placing the product in the room…', 'در حال هماهنگ کردن نور و سایه…': 'Matching light and shadow…', 'در حال نوشتن': 'Typing',
    'ساخت تصویر ناموفق بود. لطفاً دوباره تلاش کنید.': 'Image generation failed. Please try again.',
    'سهمیه امروز شما برای ساخت تصویر تمام شد؛ فردا دوباره امتحان کنید.': 'You have used today’s image quota — try again tomorrow.',
    'فقط عکس با فرمت JPG، PNG یا WebP پذیرفته می‌شود.': 'Only JPG, PNG or WebP photos are accepted.',
    'این فایل قابل خواندن نیست. لطفاً عکس دیگری انتخاب کنید.': 'This file can’t be read. Please choose another photo.',
    'لطفاً ابتدا عکس اتاق خود را انتخاب کنید.': 'Please choose a photo of your room first.', 'لطفاً یک محصول انتخاب کنید.': 'Please choose a product.',
    'پاسخی دریافت نشد. لطفاً دوباره تلاش کنید.': 'No answer received. Please try again.', 'ارسال پیام ناموفق بود.': 'Could not send the message.',
    'دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً امتحان کنید یا با فروشگاه تماس بگیرید.': 'The smart assistant isn’t set up yet (no API key). Please try later or contact the shop.',
    'سلام! من دستیار سامیران هستم 🌿 درباره انتخاب مبل، تخت، رنگ‌ها و چیدمان خانه کمکتان می‌کنم. اندازه اتاق، سبک دلخواه و بودجه‌تان را بگویید تا بهترین گزینه‌ها را پیشنهاد بدهم.': 'Hi! I’m Samiran’s assistant 🌿 I can help you choose sofas, beds, colours and layout. Tell me your room size, style and budget and I’ll suggest the best options.',
    // About
    'داستان': 'Story', 'از یک کارگاه کوچک': 'From a small workshop', 'تا خانه‌های شما': 'to your homes',
    'طراحی‌های ما ترکیبی از اصالت کلاسیک و سادگی مدرن است: خطوط آرام، رنگ‌های گرم و جزئیاتی که از نزدیک دیده می‌شوند.': 'Our designs blend classic character with modern simplicity: calm lines, warm colours and details you notice up close.',
    'مسیر ما': 'Our journey', 'سال‌ها': 'Years of', 'تجربه': 'experience', 'شروع در کارگاه': 'Started in the workshop',
    'ساخت اولین مبل‌های سفارشی برای خانواده و دوستان.': 'Building our first custom sofas for family and friends.', 'افتتاح گالری': 'Gallery opens',
    'گالری سامیران در تهران درهای خود را به روی مشتریان باز کرد.': 'The Samiran gallery in Tehran opened its doors to customers.',
    'فروشگاه آنلاین': 'Online store', 'خرید آنلاین با دستیار هوشمند و ارسال به سراسر ایران.': 'Online shopping with a smart assistant and delivery across Iran.',
    'ارزش‌های ما': 'Our values', 'مواد مرغوب': 'Quality materials', 'چوب خشک‌شده، فوم سرد و پارچه‌های بادوام و ضدلک.': 'Kiln-dried wood, cold-cure foam and durable, stain-resistant fabrics.',
    'ساخت دست': 'Handmade', 'دوخت و مونتاژ به دست استادکاران باتجربه.': 'Sewn and assembled by experienced craftspeople.',
    'مشاوره صادقانه': 'Honest advice', 'کمک می‌کنیم چیزی را بخرید که واقعاً به خانه‌تان می‌آید.': 'We help you buy what truly suits your home.',
    'با ما در تماس باشید': 'Get in touch',
    // Contact
    'برای مشاوره خرید، سفارش اختصاصی یا پیگیری سفارش با ما در ارتباط باشید.': 'Contact us for buying advice, custom orders or order tracking.',
    'تماس تلفنی': 'Phone', 'ایمیل': 'Email', 'آدرس گالری': 'Gallery address', 'نام و نام خانوادگی': 'Full name', 'شماره موبایل': 'Mobile number',
    'موضوع': 'Subject', 'مشاوره خرید': 'Buying advice', 'سفارش اختصاصی': 'Custom order', 'پیگیری سفارش': 'Order tracking',
    'خدمات پس از فروش': 'After-sales service', 'سایر': 'Other', 'پیام': 'Message', 'ساعات کاری': 'Opening hours', 'راه‌های ارتباطی': 'Ways to reach us',
    'نقشه موقعیت گالری سامیران': 'Map of the Samiran gallery', 'پیام شما دریافت شد.': 'Your message was received.', 'متن پیام خیلی کوتاه است.': 'The message is too short.',
    // 404
    'این صفحه': 'This page', 'پیدا نشد': 'was not found', 'بازگشت به خانه': 'Back to home',
    'شاید آدرس اشتباه تایپ شده یا این محصول دیگر موجود نیست. از اینجا ادامه دهید:': 'The address may be mistyped, or the product is no longer available. Continue from here:',
    'صفحه پیدا نشد (۴۰۴)': 'Page not found (404)',
    // Product page
    'موجود در انبار — آماده ارسال': 'In stock — ready to ship', 'افزودن به سبد خرید': 'Add to cart', 'امتحان کن در خونه من': 'Try it in my home',
    'ارسال ایمن به سراسر ایران': 'Safe delivery across Iran', 'مشاوره خرید:': 'Buying advice:', 'درباره این محصول': 'About this product',
    'ویژگی‌ها': 'Features', 'مشخصات و ابعاد': 'Specs & dimensions', 'ابعاد (عرض × عمق × ارتفاع)': 'Size (W × D × H)', 'جنس': 'Material',
    'رنگ‌های موجود': 'Available colours', 'ضمانت': 'Warranty', 'کد محصول': 'Product code', 'شاید': 'You may', 'این‌ها را هم بپسندید': 'also like these',
    'تصاویر محصول — با کلیدهای جهت‌دار جابه‌جا شوید': 'Product images — use the arrow keys', 'تصویر قبلی': 'Previous image', 'تصویر بعدی': 'Next image',
    'تصاویر محصول': 'Product images', 'گالری تصاویر': 'Image gallery', 'تعداد': 'Quantity', 'افزایش تعداد': 'Increase quantity', 'کاهش تعداد': 'Decrease quantity',
    'جزئیات محصول': 'Product details', 'فعلاً ناموجود؛ برای سفارش تماس بگیرید': 'Out of stock for now — call to order',
    // Colours
    'کرم': 'Cream', 'کاراملی': 'Caramel', 'قهوه‌ای شکلاتی': 'Chocolate brown', 'بژ روشن': 'Light beige', 'طوسی گرم': 'Warm grey',
    'سبز زیتونی': 'Olive green', 'قهوه‌ای': 'Brown', 'گردویی': 'Walnut', 'بلوط روشن': 'Light oak', 'بلوط طبیعی': 'Natural oak',
    'مرمر کرم': 'Cream marble', 'مرمر قهوه‌ای': 'Brown marble', 'بژ': 'Beige', 'طلایی مات': 'Matte gold', 'کرم مات': 'Matte cream',
    // Products: names
    'مبل سه‌نفره آرام': 'Aram 3-seater sofa', 'مبل ال مهتاب': 'Mahtab L-shaped sofa', 'تخت دونفره رویا': 'Roya double bed',
    'تخت چوبی شبنم': 'Shabnam wooden bed', 'میز ناهارخوری سرو': 'Sarv dining table', 'میز جلومبلی نیلوفر': 'Nilufar coffee table',
    'مبل تک گلنار': 'Golnar armchair', 'صندلی ناهارخوری بهار': 'Bahar dining chair', 'کنسول کهربا': 'Kahroba console',
    'میز تلویزیون دنا': 'Dena TV stand', 'آباژور ایستاده شمیم': 'Shamim floor lamp', 'آینه قدی آیه': 'Ayeh full-length mirror',
    // Products: short descriptions
    'مبل سه‌نفره با کوسن‌های پرِ نرم و پایه‌های چوب گردو.': 'Three-seat sofa with soft feather cushions and walnut legs.',
    'مبل ال بزرگ و ماژولار، مناسب نشیمن‌های جادار.': 'A large modular L-shaped sofa for roomy living rooms.',
    'تخت دونفره با تاج پارچه‌ای کاپیتونی و باکس زیر تشک.': 'Double bed with a tufted upholstered headboard and under-mattress storage.',
    'تخت دونفره تمام‌چوب با خطوط مینیمال اسکاندیناوی.': 'Solid-wood double bed with minimal Scandinavian lines.',
    'میز ناهارخوری شش‌نفره با صفحه چوب گردو.': 'Six-seat dining table with a walnut top.',
    'میز جلومبلی گرد با صفحه سنگ مرمر کرم.': 'Round coffee table with a cream marble top.',
    'مبل تک‌نفره با دسته‌های گرد و پایه‌های چوبی کوتاه.': 'Armchair with rounded arms and short wooden legs.',
    'صندلی ناهارخوری با نشیمن پارچه‌ای و پشتی منحنی.': 'Dining chair with an upholstered seat and curved back.',
    'کنسول ورودی با دو کشو و درهای ترکه‌ای.': 'Entryway console with two drawers and rattan doors.',
    'میز تلویزیون کوتاه و پهن با فضای ذخیره‌سازی زیاد.': 'Low, wide TV stand with plenty of storage.',
    'آباژور ایستاده با کلاهک کتانی و پایه چوبی.': 'Floor lamp with a linen shade and wooden base.',
    'آینه قدی کمانی با قاب چوب گردو.': 'Arched full-length mirror with a walnut frame.',
    // Products: descriptions
    'مبل «آرام» با خطوط ساده و نشیمن عمیق طراحی شده تا ساعت‌ها راحت بنشینید. اسکلت از چوب راش خشک‌شده، فوم سرد با تراکم بالا و پارچه کتان مخملی ضدلک دارد.': 'The “Aram” sofa has clean lines and a deep seat so you can sit comfortably for hours. It has a kiln-dried beech frame, high-density cold-cure foam and stain-resistant velvet-linen fabric.',
    '«مهتاب» یک مبل ال ماژولار است که جهت آن را می‌توانید چپ یا راست انتخاب کنید. پشتی‌ها قابل جداشدن‌اند و روکش‌ها زیپ دارند تا شست‌وشو آسان باشد.': '“Mahtab” is a modular L-shaped sofa — choose a left or right corner. The back cushions are removable and the covers zip off for easy washing.',
    'تخت «رویا» با تاج بلند کاپیتونی حس یک اتاق هتل گرم را به خانه می‌آورد. زیر تشک یک باکس جادار با جک گازی برای نگهداری ملحفه‌ها دارد.': 'With its tall tufted headboard, the “Roya” bed brings a cosy hotel feel home. Under the mattress is a roomy gas-lift storage box for bedding.',
    '«شبنم» از چوب بلوط طبیعی ساخته شده و با روغن گیاهی پرداخت شده است. ارتفاع کم و تاج ساده آن، اتاق خواب را بزرگ‌تر و آرام‌تر نشان می‌دهد.': '“Shabnam” is made of natural oak finished with plant oil. Its low height and simple headboard make a bedroom feel bigger and calmer.',
    'میز «سرو» صفحه‌ای یکپارچه از روکش گردو با لبه‌های گرد دارد و پایه‌های مخروطی آن ظاهری سبک و کلاسیک می‌سازد. مناسب شش نفر.': 'The “Sarv” table has a one-piece walnut-veneer top with rounded edges, and its tapered legs give it a light, classic look. Seats six.',
    '«نیلوفر» یک میز گرد با صفحه سنگ مرمر طبیعی و پایه چوبی استوانه‌ای است؛ ترکیبی از گرمای چوب و ظرافت سنگ.': '“Nilufar” is a round table with a natural marble top and a cylindrical wooden base — the warmth of wood with the elegance of stone.',
    '«گلنار» برای گوشه مطالعه یا کنار پنجره ساخته شده؛ پشتی بلند و دسته‌های گرد آن بدن را کاملاً در بر می‌گیرد.': '“Golnar” is made for a reading nook or a spot by the window; its high back and rounded arms wrap around you.',
    'صندلی «بهار» با پشتی منحنی چوبی و نشیمن پارچه‌ای، هم با میز سرو و هم با میزهای مدرن هماهنگ است.': 'The “Bahar” chair, with its curved wooden back and fabric seat, suits the Sarv table as well as modern tables.',
    '«کهربا» یک کنسول باریک برای ورودی خانه است؛ درهای ترکه‌ای و دستگیره‌های برنجی، حسی کلاسیک و گرم به فضا می‌دهند.': '“Kahroba” is a slim entryway console; rattan doors and brass handles give the space a warm, classic feel.',
    '«دنا» با طول ۱۸۰ سانتی‌متر برای تلویزیون‌های بزرگ مناسب است و سه کمد با درهای نرم‌بسته دارد.': 'At 180 cm long, “Dena” suits large TVs and has three cabinets with soft-close doors.',
    '«شمیم» نوری گرم و ملایم در فضا پخش می‌کند. کلاهک کتانی کرم و پایه سه‌پایه چوبی آن کنار هر مبلی می‌نشیند.': '“Shamim” spreads a soft, warm light. Its cream linen shade and wooden tripod sit well beside any sofa.',
    'آینه «آیه» با فرم کمانی و قاب باریک چوبی، نور را در خانه پخش می‌کند و فضا را بزرگ‌تر نشان می‌دهد.': 'The arched “Ayeh” mirror with its slim wooden frame spreads light around the home and makes rooms look bigger.',
    // Products: features & materials
    'اسکلت چوب راش': 'Beech-wood frame', 'فوم سرد با تراکم بالا': 'High-density cold-cure foam', 'پارچه ضدلک و قابل شست‌وشو': 'Stain-resistant, washable fabric',
    'پایه چوب گردو': 'Walnut legs', 'ماژولار، جهت چپ یا راست': 'Modular, left or right corner', 'روکش زیپ‌دار قابل شست‌وشو': 'Washable zip-off covers',
    'پشتی‌های جداشونده': 'Removable back cushions', 'مناسب ۵ تا ۶ نفر': 'Seats 5 to 6', 'تاج کاپیتونی دوخت دستی': 'Hand-stitched tufted headboard',
    'باکس زیر تشک با جک گازی': 'Gas-lift under-mattress storage', 'مناسب تشک ۱۶۰×۲۰۰': 'Fits a 160×200 mattress', 'تخته‌های زیر تشک انعطاف‌پذیر': 'Flexible slats',
    'چوب بلوط طبیعی': 'Natural oak', 'پرداخت روغن گیاهی بی‌خطر': 'Safe plant-oil finish', 'مونتاژ آسان بدون ابزار خاص': 'Easy assembly, no special tools',
    'مناسب ۶ نفر': 'Seats 6', 'روکش گردوی طبیعی': 'Natural walnut veneer', 'لبه‌های گرد و ایمن': 'Rounded, safe edges', 'پوشش ضدآب و ضدخش': 'Water- and scratch-resistant finish',
    'صفحه سنگ مرمر طبیعی': 'Natural marble top', 'پایه چوب راش توپر': 'Solid beech base', 'قطر ۸۰ سانتی‌متر': '80 cm diameter',
    'پشتی بلند ارگونومیک': 'Ergonomic high back', 'پارچه بوکله نرم': 'Soft bouclé fabric', 'پایه چوب راش': 'Beech legs',
    'پشتی منحنی چوبی': 'Curved wooden back', 'نشیمن پارچه‌ای قابل تعویض': 'Replaceable fabric seat', 'پایه‌های ضدخش': 'Scratch-free feet',
    'دو کشو و دو در': 'Two drawers, two doors', 'درهای ترکه‌ای دست‌بافت': 'Hand-woven rattan doors', 'دستگیره برنجی': 'Brass handles',
    'سه کمد با درهای نرم‌بسته': 'Three soft-close cabinets', 'سوراخ عبور کابل': 'Cable outlet', 'تحمل تا ۶۰ کیلوگرم': 'Holds up to 60 kg',
    'کلاهک کتان طبیعی': 'Natural linen shade', 'پایه سه‌پایه چوبی': 'Wooden tripod base', 'سرپیچ E27 با نور گرم': 'E27 socket, warm light',
    'قاب چوب گردو': 'Walnut frame', 'شیشه آینه ۵ میلی‌متری': '5 mm mirror glass', 'قابل نصب روی دیوار یا تکیه به دیوار': 'Wall-mounted or leaning',
    'چوب راش': 'beech wood', 'فوم سرد': 'cold-cure foam', 'پارچه کتان مخملی': 'velvet linen', 'چوب روسی': 'Russian pine', 'پارچه بوکله': 'bouclé fabric',
    'MDF مقاوم': 'durable MDF', 'پارچه مخمل': 'velvet', 'MDF با روکش گردو': 'walnut-veneer MDF', 'سنگ مرمر': 'marble', 'پارچه کتان': 'linen',
    'چوب گردو': 'walnut', 'ترکه طبیعی': 'natural rattan', 'برنج': 'brass', 'MDF با روکش چوب بلوط': 'oak-veneer MDF', 'آینه': 'mirror',
    '۵ سال ضمانت اسکلت': '5-year frame warranty'
  };
  // Headings whose words are split across <em>/<br>: replaced as a whole element.
  var H = {
    'خانه‌ای گرم،با مبلمانی که می‌ماند': 'A <em>warm</em> home,<br>with furniture that <em>lasts</em>',
    'مبل را داخل خانه خودت ببین': 'See the sofa <em>in your own home</em>',
    'از نزدیک ببینید و لمس کنید': '<em>Come closer</em> — see and touch',
    'سال‌ها تجربه': '<em>Years</em> of experience',
    'خانه‌ای گرم، با مبلمانی که می‌ماند': 'A <em>warm</em> home,<br>with furniture that <em>lasts</em>',
    'برای هر گوشه از خانه': '<em>For every corner</em> of your home',
    'محبوب‌ترین محصولات': '<em>Most loved</em> pieces',
    'قبل از خرید، ببین مبل را داخل خانه خودت ببین': 'Before you buy, see the sofa <em>in your own home</em>',
    'ساده، گرم و ماندگار': '<em>Simple, warm</em> and lasting',
    'گالری ما از نزدیک ببینید و لمس کنید': 'Visit our gallery — <em>see and touch</em>',
    'هر فضا، یک انتخاب': 'Every space, <em>one choice</em>',
    'دستیار هوشمند مشاور همیشه در دسترس': 'Smart assistant — an advisor <em>always on hand</em>',
    'از یک کارگاه کوچک تا خانه‌های شما': '<em>From a small workshop</em> to your homes',
    'خوشحال می‌شویم صدایتان را بشنویم': 'We’d love to <em>hear from you</em>',
    'شاید این‌ها را هم بپسندید': '<em>You may</em> also like',
    'این صفحه پیدا نشد': '<em>This page</em> was not found',
    'محصولات را بچرخانید': 'Spin through <em>the collection</em>',
    'نمایش سه‌بعدی محصولات را بچرخانید': '3D showcase — <em>spin the collection</em>',
    'تسویه‌حساب': 'Checkout'
  };

  function hkey(t) { return t.replace(/[\s\u200c]+/g, ''); }
  var HK = {}; Object.keys(H).forEach(function (k) { HK[hkey(k)] = H[k]; });

  /* ---------- Helpers ---------- */
  var FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
  function latin(s) {
    return s.replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); })
            .replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); })
            .replace(/٬/g, ',').replace(/٫/g, '.').replace(/٪/g, '%').replace(/،/g, ',').replace(/؛/g, ';').replace(/؟/g, '?')
            .replace(/«/g, '“').replace(/»/g, '”');
  }
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  var hasFa = /[؀-ۿ]/;
  var NUM = '([۰-۹0-9٬,]+)';
  var P = [
    [new RegExp('^' + NUM + ' تومان$'), function (m) { return m[1] + ' Toman'; }],
    [new RegExp('^' + NUM + ' محصول$'), function (m) { return m[1] + (m[1] === '۱' ? ' product' : ' products'); }],
    [new RegExp('^' + NUM + '٪ تخفیف$'), function (m) { return m[1] + '% off'; }],
    [new RegExp('^' + NUM + ' سال ضمانت$'), function (m) { return m[1] + '-year warranty'; }],
    [new RegExp('^عرض ' + NUM + '$'), function (m) { return 'Width ' + m[1]; }],
    [new RegExp('^ارتفاع ' + NUM + '$'), function (m) { return 'Height ' + m[1]; }],
    [new RegExp('^عمق ' + NUM + '$'), function (m) { return 'Depth ' + m[1]; }],
    [new RegExp('^' + NUM + ' × ' + NUM + ' × ' + NUM + ' سانتی‌متر$'), function (m) { return m[1] + ' × ' + m[2] + ' × ' + m[3] + ' cm'; }],
    [new RegExp('^' + NUM + ' تا ' + NUM + '$'), function (m) { return m[1] + ' – ' + m[2]; }],
    [/^(.+) — تصویر ([۰-۹0-9]+)$/, function (m) { return tr(m[1]) && tr(m[1]) + ' — image ' + m[2]; }],
    [/^نمایش تصویر ([۰-۹0-9]+)$/, function (m) { return 'Show image ' + m[1]; }],
    [/^افزودن (.+) به سبد خرید$/, function (m) { return 'Add ' + (tr(m[1]) || m[1]) + ' to cart'; }],
    [/^حذف (.+) از سبد$/, function (m) { return 'Remove ' + (tr(m[1]) || m[1]) + ' from cart'; }],
    [/^تعداد (.+)$/, function (m) { return 'Quantity of ' + (tr(m[1]) || m[1]); }],
    [/^دسته‌بندی (.+)$/, function (m) { return tr(m[1]) && 'Category: ' + tr(m[1]); }],
    [/^محصولات (.+)$/, function (m) { return tr(m[1]) && tr(m[1]) + ' — products'; }],
    [/^خرید (.+)$/, function (m) { return tr(m[1]) && 'Shop ' + tr(m[1]); }],
    [/^مشخصات فنی (.+)$/, function (m) { return tr(m[1]) && 'Specifications — ' + tr(m[1]); }],
    [/^«(.+)» به سبد اضافه شد\.$/, function (m) { return '“' + (tr(m[1]) || m[1]) + '” added to cart.'; }],
    [/^«(.+)» فعلاً ناموجود است\.$/, function (m) { return '“' + (tr(m[1]) || m[1]) + '” is out of stock for now.'; }],
    [/^با (.+)$/, function (m) { return tr(m[1]) && 'With ' + tr(m[1]); }],
    [/^سبد خرید \(([۰-۹0-9]+) کالا\)$/, function (m) { return 'Cart (' + m[1] + (m[1] === '۱' ? ' item)' : ' items)'); }],
    [/^امروز ([۰-۹0-9]+) تصویر دیگر می‌توانید بسازید\.$/, function (m) { return 'You can create ' + m[1] + ' more images today.'; }],
    [/^نمایش آدرس کامل فروشگاه: (.+)$/, function (m) { return 'Show the full store address: ' + (tr(m[1]) || m[1]); }],
    [/^© ([۰-۹0-9]+) سامیران \| SAMIRAN — همه حقوق محفوظ است\.$/, function () { return '© ' + new Date().getFullYear() + ' Samiran | SAMIRAN — All rights reserved.'; }],
    [/^رنگ: (.+)$/, function (m) { return 'Colour: ' + (tr(m[1]) || m[1]); }],
    [/^(.+): (.+)$/, function (m) { var a = tr(m[1]), b = tr(m[2]); return a && b && a + ': ' + b; }]
  ];
  function tr(s) {
    var n = norm(s);
    if (!n || !hasFa.test(n)) return null;
    if (D[n] != null) return D[n];
    for (var i = 0; i < P.length; i++) { var m = n.match(P[i][0]); if (m) { var r = P[i][1](m); if (r) return r; } }
    var seps = [' | ', ' — ', ' · ', '، '];
    for (var j = 0; j < seps.length; j++) {
      if (n.indexOf(seps[j]) < 0) continue;
      var parts = n.split(seps[j]), any = false;
      var out = parts.map(function (p) { var t = tr(p); if (t) any = true; return t || p; });
      if (any) return out.join(seps[j] === '، ' ? ', ' : seps[j]);
    }
    return null;
  }

  /* ---------- DOM translation ---------- */
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'data-label'];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, NOSCRIPT: 1 };
  function textNode(n) {
    var v = n.nodeValue;
    if (!v || !hasFa.test(v) && !/[۰-۹]/.test(v)) return;
    var p = n.parentElement;
    if (!p || SKIP[p.nodeName] || p.closest('[data-no-i18n],.chat__msg--bot,.chat__msg--assistant')) return;
    var t = tr(v);
    var lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
    var nv = t != null ? lead + latin(t) + trail : latin(v);
    if (nv !== v) n.nodeValue = nv;
  }
  function element(el) {
    if (el.nodeType !== 1 || SKIP[el.nodeName]) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]);
      if (a && hasFa.test(a)) { var t = tr(a); el.setAttribute(ATTRS[i], latin(t != null ? t : a)); }
    }
    if (/^(H1|H2|H3)$/.test(el.nodeName) && el.querySelector('em,strong,br')) {
      var k = hkey(el.textContent), h = HK[k];
      if (h) { el.innerHTML = el.querySelector('strong') ? h.replace(/<(\/?)em>/g, '<$1strong>') : h; return; }
    }
  }
  function walk(rootNode) {
    if (rootNode.nodeType === 3) return textNode(rootNode);
    if (rootNode.nodeType !== 1) return;
    element(rootNode);
    var all = rootNode.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) element(all[i]);
    var w = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(textNode);
  }

  function updateButton() {
    var b = document.getElementById('nexvLangBtn');
    if (!b) return;
    b.textContent = lang === 'en' ? 'فا' : 'EN';
    b.setAttribute('aria-label', lang === 'en' ? 'Switch language to Persian' : 'تغییر زبان به انگلیسی');
    b.setAttribute('lang', lang === 'en' ? 'fa' : 'en');
    b.setAttribute('aria-pressed', String(lang === 'en'));
  }

  function setLang(next) {
    try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
    // Reload so every server-rendered string starts from the source language again.
    root.classList.add('lang-switching');
    setTimeout(function () { location.reload(); }, 180);
  }

  function start() {
    updateButton();
    var btn = document.getElementById('nexvLangBtn');
    if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); setLang(lang === 'en' ? 'fa' : 'en'); });
    if (lang !== 'en') return;
    root.lang = 'en'; root.dir = 'ltr'; root.classList.add('lang-en');
    walk(document.body);
    var t = tr(document.title); if (t) document.title = latin(t);
    root.classList.remove('i18n-pending');
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === 'characterData') textNode(m.target);
        else if (m.type === 'attributes') element(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  window.smrI18n = { lang: lang, t: function (s) { return lang === 'en' ? (tr(s) != null ? latin(tr(s)) : latin(s)) : s; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
