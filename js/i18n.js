const DICT = {
  th: {
    'nav.home': 'หน้าหลัก', 'nav.schedule': 'ตั้งเวลา', 'nav.history': 'ประวัติ', 'nav.settings': 'ตั้งค่า',
    'common.cancel': 'ยกเลิก', 'common.confirm': 'ยืนยัน', 'common.save': 'บันทึก', 'common.close': 'ปิด',
    'common.retry': 'ลองใหม่', 'common.loading': 'กำลังโหลด…', 'common.saved': 'บันทึกแล้ว',
    'common.error': 'เกิดข้อผิดพลาด ลองอีกครั้ง',
    'time.now': 'เมื่อสักครู่', 'time.s': '{n} วินาทีก่อน', 'time.m': '{n} นาทีก่อน', 'time.h': '{n} ชม.ก่อน', 'time.d': '{n} วันก่อน',
    'time.inM': 'อีก {n} นาที', 'time.inH': 'อีก {n} ชม.', 'time.inD': 'อีก {n} วัน',
    'day.0': 'อา', 'day.1': 'จ', 'day.2': 'อ', 'day.3': 'พ', 'day.4': 'พฤ', 'day.5': 'ศ', 'day.6': 'ส',
    'dayfull.0': 'อาทิตย์', 'dayfull.1': 'จันทร์', 'dayfull.2': 'อังคาร', 'dayfull.3': 'พุธ', 'dayfull.4': 'พฤหัสบดี', 'dayfull.5': 'ศุกร์', 'dayfull.6': 'เสาร์',

    'login.tagline': 'ดูแลและให้อาหารแมวของคุณ จากที่ไหนก็ได้',
    'login.title': 'เข้าสู่ระบบ', 'login.signup': 'สมัครสมาชิก',
    'login.userOrEmail': 'ชื่อผู้ใช้หรืออีเมล', 'login.user': 'ชื่อผู้ใช้', 'login.email': 'อีเมล (ใช้กู้รหัสผ่าน)',
    'login.pass': 'รหัสผ่าน', 'login.confirm': 'ยืนยันรหัสผ่าน', 'login.show': 'แสดง', 'login.hide': 'ซ่อน',
    'login.remember': 'จำฉันไว้', 'login.forgot': 'ลืมรหัสผ่าน?', 'login.google': 'ดำเนินการต่อด้วย Google', 'login.or': 'หรือ',
    'login.forgotHint': 'ลืมรหัสผ่าน? เราจะส่งลิงก์ตั้งรหัสใหม่ไปที่อีเมลที่คุณใช้สมัคร',
    'login.errBad': 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'login.errConfirm': 'ยังไม่ได้ยืนยันอีเมล ตรวจกล่องจดหมายแล้วกดลิงก์ยืนยัน', 'login.errMismatch': 'รหัสผ่านไม่ตรงกัน',
    'login.errShort': 'รหัสผ่านอย่างน้อย 8 ตัวอักษร', 'login.errUser': 'ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 _ . - (3–20 ตัว)',
    'login.errEmail': 'กรอกอีเมลที่ถูกต้อง', 'login.askEmail': 'กรอกอีเมลในช่องด้านบนก่อน แล้วกด "ลืมรหัสผ่าน?" อีกครั้ง',
    'login.resetSent': 'ส่งลิงก์ตั้งรหัสใหม่ไปที่อีเมลแล้ว', 'login.checkMail': 'สมัครแล้ว กรุณาตรวจอีเมลเพื่อยืนยันบัญชี',
    'reset.title': 'ตั้งรหัสผ่านใหม่', 'reset.save': 'บันทึกรหัสผ่านใหม่', 'reset.done': 'เปลี่ยนรหัสผ่านแล้ว',

    'home.board': 'เครื่อง', 'home.camera': 'กล้อง', 'state.online': 'ออนไลน์', 'state.offline': 'ออฟไลน์', 'state.connecting': 'กำลังเชื่อมต่อ',
    'home.seen': 'ติดต่อ {x}', 'home.seenAt': 'ติดต่อล่าสุด {x}', 'home.frameAt': 'ภาพล่าสุด {x}', 'home.neverSeen': 'ยังไม่เคยติดต่อ',
    'home.bannerTitle': 'ติดต่อเครื่องไม่ได้', 'home.bannerSub': 'รอบที่ตั้งไว้จะไม่ทำงานขณะออฟไลน์',
    'home.noNet': 'ไม่มีอินเทอร์เน็ต ข้อมูลอาจไม่ล่าสุด',
    'home.live': 'สด · หน่วง ~3 วิ', 'home.frozen': 'ภาพหยุด · {x}',
    'home.camOffTitle': 'กล้องออฟไลน์', 'home.camOffSub': 'เห็นล่าสุด {x}', 'home.camLoading': 'กำลังเชื่อมต่อกล้อง…',
    'home.snapshot': 'จับภาพ', 'home.refresh': 'รีเฟรช', 'home.fullscreen': 'เต็มจอ', 'home.snapshotOk': 'บันทึกภาพแล้ว',
    'home.feedTitle': 'ให้อาหารด่วน', 'home.today': 'วันนี้ {a} / {b} g', 'home.feedBtn': 'ให้อาหารเลย', 'home.water': 'ให้น้ำ',
    'home.offReason': 'เครื่องออฟไลน์ ให้อาหารไม่ได้', 'home.limitReason': 'เกินขีดจำกัดวันนี้ {b} g', 'home.camOnlyNote': 'ให้อาหารได้ แต่ดูภาพไม่ได้',
    'home.confirmFeed': 'ให้อาหาร {n} g ใช่ไหม?', 'home.confirmFeedSub': 'วันนี้ให้แล้ว {a} g · หลังครั้งนี้ {c} / {b} g',
    'home.confirmWater': 'ให้น้ำ {n} ml ใช่ไหม?', 'home.confirmWaterSub': 'เลือกปริมาณน้ำ (โดยประมาณ)',
    'cmd.sending': 'กำลังส่งคำสั่ง…', 'cmd.waiting': 'รอเครื่องรับคำสั่ง…', 'cmd.dispensingFeed': 'กำลังจ่ายอาหาร {n} g…', 'cmd.dispensingWater': 'กำลังจ่ายน้ำ {n} ml…',
    'cmd.note': 'ปุ่มถูกล็อกชั่วคราว ดูกล้องได้ตามปกติ',
    'cmd.successFeed': 'จ่ายอาหาร {n} g แล้ว', 'cmd.successWater': 'จ่ายน้ำ {n} ml แล้ว',
    'cmd.failed': 'จ่ายไม่สำเร็จ', 'cmd.retry': 'ลองอีกครั้ง',
    'cmd.notSent': 'ยังไม่ได้ส่งคำสั่ง ไม่มีอาหารถูกจ่าย',
    'cmd.unconfirmed': 'ยังไม่ได้รับการยืนยันจากเครื่อง อาจจ่ายไปแล้ว อย่ากดซ้ำ ดูกล้องหรือประวัติ',
    'err.device_offline': 'เครื่องออฟไลน์ ยังไม่ได้ส่งคำสั่ง', 'err.busy': 'เครื่องกำลังทำงานอยู่ รอสักครู่',
    'err.over_feed_limit': 'เกินขีดจำกัดต่อครั้ง', 'err.over_day_limit': 'เกินขีดจำกัดต่อวัน',
    'err.no_device': 'ยังไม่ได้จับคู่เครื่อง', 'err.bad_amount': 'ปริมาณไม่ถูกต้อง',
    'err.pair_failed': 'รหัสเครื่องหรือรหัสจับคู่ไม่ถูกต้อง (หรือมีคนจับคู่แล้ว)', 'err.already_paired': 'บัญชีนี้จับคู่เครื่องไว้แล้ว',
    'home.next': 'มื้อถัดไป', 'home.noNext': 'ยังไม่มีมื้อถัดไป',
    'home.food': 'อาหารที่เหลือ', 'home.foodEst': 'ประมาณจากกล้อง · ตรวจเมื่อ {x}', 'home.foodNone': 'ยังไม่มีข้อมูลระดับอาหาร',
    'food.full': 'เต็ม', 'food.half': 'ครึ่งถัง', 'food.low': 'ใกล้หมด', 'food.empty': 'หมด', 'home.foodLowHint': 'อาหารใกล้หมด เติมในถัง',
    'home.last': 'ล่าสุด {x}', 'home.lastNone': 'ยังไม่มีประวัติ', 'home.seeHistory': 'ดูประวัติ',
    'noDevice.title': 'จับคู่เครื่องให้อาหารของคุณ', 'noDevice.sub': 'กรอกรหัสเครื่องและรหัสจับคู่ที่ติดอยู่บนเครื่อง', 'noDevice.btn': 'จับคู่เลย',

    'sch.title': 'ตั้งเวลาให้อาหาร', 'sch.summary': '{n} รอบ · รวม {g} g ต่อวัน', 'sch.limit': 'ขีดจำกัด {b} g',
    'sch.cloudNote': 'รอบที่ตั้งไว้เก็บบน Cloud ถ้าเครื่องออฟไลน์ รอบนั้นจะไม่ทำงาน',
    'sch.empty': 'ยังไม่มีรอบให้อาหาร', 'sch.emptySub': 'เพิ่มรอบแรกของคุณ', 'sch.add': 'เพิ่มรอบ', 'sch.edit': 'แก้ไขรอบ', 'sch.new': 'เพิ่มรอบใหม่',
    'sch.time': 'เวลา', 'sch.days': 'วัน', 'sch.everyDay': 'ทุกวัน', 'sch.amount': 'ปริมาณต่อรอบ',
    'sch.delete': 'ลบรอบนี้', 'sch.deleteQ': 'ลบรอบนี้ใช่ไหม?', 'sch.deleteSub': 'ลบแล้วกู้คืนไม่ได้',
    'sch.errDup': 'มีรอบเวลานี้แล้ว', 'sch.errDays': 'เลือกอย่างน้อย 1 วัน', 'sch.warnLimit': 'รวมต่อวันเกินขีดจำกัด {b} g (บันทึกได้ แต่เครื่องอาจข้ามรอบ)',
    'sch.toggle': 'เปิด/ปิดรอบ {t}',

    'his.title': 'ประวัติการให้อาหาร', 'his.todayFed': 'วันนี้ให้ไปแล้ว', 'his.times': '{n} ครั้ง', 'his.missedN': 'พลาด {n}', 'his.waterN': 'น้ำ {n} ml',
    'his.all': 'ทั้งหมด', 'his.success': 'สำเร็จ', 'his.failed': 'ล้มเหลว', 'his.missed': 'พลาด',
    'his.r.today': 'วันนี้', 'his.r.7': '7 วัน', 'his.r.30': '30 วัน', 'his.yesterday': 'เมื่อวาน',
    'his.manual': 'ด้วยมือ', 'his.scheduled': 'ตามเวลา', 'his.waterManual': 'ให้น้ำ · ด้วยมือ', 'his.deviceOffline': 'เครื่องออฟไลน์',
    'his.more': 'โหลดเพิ่ม', 'his.empty': 'ยังไม่มีประวัติการให้อาหาร', 'his.noMatch': 'ไม่พบรายการในช่วงนี้', 'his.clearFilter': 'ล้างตัวกรอง',

    'set.title': 'ตั้งค่า', 'set.device': 'เครื่องให้อาหาร (ESP32)', 'set.deviceId': 'รหัสเครื่อง', 'set.status': 'สถานะ', 'set.wifi': 'Wi-Fi', 'set.lastSeen': 'ติดต่อล่าสุด',
    'set.signal.good': 'ดี', 'set.signal.fair': 'พอใช้', 'set.signal.weak': 'อ่อน', 'set.check': 'ตรวจสอบการเชื่อมต่อ', 'set.repair': 'จับคู่ใหม่',
    'set.wifiNote': 'Wi-Fi ของเครื่องเปลี่ยนที่ตัวเครื่อง หน้านี้แสดงสถานะเท่านั้น', 'set.repairQ': 'ยกเลิกการจับคู่เครื่องนี้?', 'set.repairSub': 'จะควบคุมเครื่องไม่ได้จนกว่าจะจับคู่ใหม่',
    'set.cam': 'กล้อง (ESP32-CAM)', 'set.camFrame': 'ภาพล่าสุด', 'set.camTest': 'ทดสอบกล้อง', 'set.checking': 'กำลังตรวจสอบ…',
    'set.limits': 'ขีดจำกัดการให้อาหาร', 'set.maxFeed': 'สูงสุดต่อครั้ง', 'set.maxDay': 'สูงสุดต่อวัน',
    'set.language': 'ภาษา', 'set.account': 'บัญชี', 'set.username': 'ชื่อผู้ใช้', 'set.email': 'อีเมล', 'set.changePass': 'เปลี่ยนรหัสผ่าน', 'set.newPass': 'รหัสผ่านใหม่',
    'set.logout': 'ออกจากระบบ', 'set.logoutQ': 'ออกจากระบบใช่ไหม?',
    'pair.code': 'รหัสเครื่อง', 'pair.pair': 'รหัสจับคู่', 'pair.step1': 'ตรวจสอบ', 'pair.ok': 'จับคู่สำเร็จ'
  },
  en: {
    'nav.home': 'Home', 'nav.schedule': 'Schedule', 'nav.history': 'History', 'nav.settings': 'Settings',
    'common.cancel': 'Cancel', 'common.confirm': 'Confirm', 'common.save': 'Save', 'common.close': 'Close',
    'common.retry': 'Retry', 'common.loading': 'Loading…', 'common.saved': 'Saved',
    'common.error': 'Something went wrong. Try again.',
    'time.now': 'just now', 'time.s': '{n} s ago', 'time.m': '{n} min ago', 'time.h': '{n} h ago', 'time.d': '{n} d ago',
    'time.inM': 'in {n} min', 'time.inH': 'in {n} h', 'time.inD': 'in {n} d',
    'day.0': 'Su', 'day.1': 'Mo', 'day.2': 'Tu', 'day.3': 'We', 'day.4': 'Th', 'day.5': 'Fr', 'day.6': 'Sa',
    'dayfull.0': 'Sunday', 'dayfull.1': 'Monday', 'dayfull.2': 'Tuesday', 'dayfull.3': 'Wednesday', 'dayfull.4': 'Thursday', 'dayfull.5': 'Friday', 'dayfull.6': 'Saturday',

    'login.tagline': 'Feed and watch your cat from anywhere',
    'login.title': 'Log in', 'login.signup': 'Sign up',
    'login.userOrEmail': 'Username or email', 'login.user': 'Username', 'login.email': 'Email (for password recovery)',
    'login.pass': 'Password', 'login.confirm': 'Confirm password', 'login.show': 'Show', 'login.hide': 'Hide',
    'login.remember': 'Remember me', 'login.forgot': 'Forgot password?', 'login.google': 'Continue with Google', 'login.or': 'or',
    'login.forgotHint': "Forgot your password? We'll email a reset link to the address you signed up with.",
    'login.errBad': 'Incorrect username or password', 'login.errConfirm': 'Email not confirmed yet. Check your inbox and tap the link.', 'login.errMismatch': "Passwords don't match",
    'login.errShort': 'Password must be at least 8 characters', 'login.errUser': 'Username: a-z 0-9 _ . - only (3–20 chars)',
    'login.errEmail': 'Enter a valid email', 'login.askEmail': 'Enter your email above first, then tap "Forgot password?" again',
    'login.resetSent': 'Reset link sent to your email', 'login.checkMail': 'Account created. Check your email to confirm it.',
    'reset.title': 'Set a new password', 'reset.save': 'Save new password', 'reset.done': 'Password changed',

    'home.board': 'Feeder', 'home.camera': 'Camera', 'state.online': 'Online', 'state.offline': 'Offline', 'state.connecting': 'Connecting',
    'home.seen': 'Seen {x}', 'home.seenAt': 'Last seen {x}', 'home.frameAt': 'Frame {x}', 'home.neverSeen': 'Never seen',
    'home.bannerTitle': "Can't reach the feeder", 'home.bannerSub': "Scheduled feeds won't run while offline",
    'home.noNet': 'No internet. Data may be outdated.',
    'home.live': 'Live · ~3 s delay', 'home.frozen': 'Frozen · {x}',
    'home.camOffTitle': 'Camera offline', 'home.camOffSub': 'Last seen {x}', 'home.camLoading': 'Connecting to camera…',
    'home.snapshot': 'Snapshot', 'home.refresh': 'Refresh', 'home.fullscreen': 'Fullscreen', 'home.snapshotOk': 'Snapshot saved',
    'home.feedTitle': 'Quick feed', 'home.today': 'Today {a} / {b} g', 'home.feedBtn': 'Feed now', 'home.water': 'Add water',
    'home.offReason': "Feeder offline. Can't dispense.", 'home.limitReason': 'Over the {b} g daily limit', 'home.camOnlyNote': "You can feed, but can't see the camera",
    'home.confirmFeed': 'Dispense {n} g?', 'home.confirmFeedSub': 'Fed today {a} g · {c} / {b} g after this',
    'home.confirmWater': 'Add {n} ml of water?', 'home.confirmWaterSub': 'Pick an amount (approximate)',
    'cmd.sending': 'Sending…', 'cmd.waiting': 'Waiting for feeder…', 'cmd.dispensingFeed': 'Dispensing {n} g…', 'cmd.dispensingWater': 'Dispensing {n} ml…',
    'cmd.note': 'Button locked for now. Camera still works.',
    'cmd.successFeed': '{n} g dispensed', 'cmd.successWater': '{n} ml dispensed',
    'cmd.failed': 'Dispensing failed', 'cmd.retry': 'Try again',
    'cmd.notSent': 'Command not sent. No food was dispensed.',
    'cmd.unconfirmed': "No confirmation yet. It may have dispensed. Don't tap again; check the camera or history.",
    'err.device_offline': 'Feeder offline. Command not sent.', 'err.busy': 'Feeder is busy. Wait a moment.',
    'err.over_feed_limit': 'Over the per-feed limit', 'err.over_day_limit': 'Over the daily limit',
    'err.no_device': 'No feeder paired yet', 'err.bad_amount': 'Invalid amount',
    'err.pair_failed': 'Wrong device code or pairing code (or already paired)', 'err.already_paired': 'This account already has a feeder paired',
    'home.next': 'Next meal', 'home.noNext': 'No upcoming meal',
    'home.food': 'Food left', 'home.foodEst': 'Estimated from camera · checked {x}', 'home.foodNone': 'No food level data yet',
    'food.full': 'Full', 'food.half': 'Half', 'food.low': 'Low', 'food.empty': 'Empty', 'home.foodLowHint': 'Food is low. Refill the hopper.',
    'home.last': 'Last {x}', 'home.lastNone': 'No history yet', 'home.seeHistory': 'History',
    'noDevice.title': 'Pair your feeder', 'noDevice.sub': 'Enter the device code and pairing code printed on the feeder', 'noDevice.btn': 'Pair now',

    'sch.title': 'Feeding schedule', 'sch.summary': '{n} feeds · {g} g per day', 'sch.limit': 'Limit {b} g',
    'sch.cloudNote': "Schedules are stored in the cloud. If the feeder is offline, that feed won't run.",
    'sch.empty': 'No feeding times yet', 'sch.emptySub': 'Add your first feed', 'sch.add': 'Add feed', 'sch.edit': 'Edit feed', 'sch.new': 'New feed',
    'sch.time': 'Time', 'sch.days': 'Days', 'sch.everyDay': 'Every day', 'sch.amount': 'Amount per feed',
    'sch.delete': 'Delete this feed', 'sch.deleteQ': 'Delete this feed?', 'sch.deleteSub': "This can't be undone",
    'sch.errDup': 'A feed at this time already exists', 'sch.errDays': 'Pick at least 1 day', 'sch.warnLimit': 'Daily total exceeds the {b} g limit (you can save, but the feeder may skip feeds)',
    'sch.toggle': 'Toggle feed {t}',

    'his.title': 'Feeding history', 'his.todayFed': 'Fed today', 'his.times': '{n} feeds', 'his.missedN': '{n} missed', 'his.waterN': 'water {n} ml',
    'his.all': 'All', 'his.success': 'Success', 'his.failed': 'Failed', 'his.missed': 'Missed',
    'his.r.today': 'Today', 'his.r.7': '7 days', 'his.r.30': '30 days', 'his.yesterday': 'Yesterday',
    'his.manual': 'Manual', 'his.scheduled': 'Scheduled', 'his.waterManual': 'Water · manual', 'his.deviceOffline': 'feeder offline',
    'his.more': 'Load more', 'his.empty': 'No history yet', 'his.noMatch': 'Nothing in this range', 'his.clearFilter': 'Clear filters',

    'set.title': 'Settings', 'set.device': 'Feeder (ESP32)', 'set.deviceId': 'Device ID', 'set.status': 'Status', 'set.wifi': 'Wi-Fi', 'set.lastSeen': 'Last seen',
    'set.signal.good': 'Good', 'set.signal.fair': 'Fair', 'set.signal.weak': 'Weak', 'set.check': 'Check connection', 'set.repair': 'Pair again',
    'set.wifiNote': "Change the feeder's Wi-Fi on the feeder itself. This page only shows its status.", 'set.repairQ': 'Unpair this feeder?', 'set.repairSub': "You can't control it until you pair again",
    'set.cam': 'Camera (ESP32-CAM)', 'set.camFrame': 'Latest frame', 'set.camTest': 'Test camera', 'set.checking': 'Checking…',
    'set.limits': 'Feeding limits', 'set.maxFeed': 'Max per feed', 'set.maxDay': 'Max per day',
    'set.language': 'Language', 'set.account': 'Account', 'set.username': 'Username', 'set.email': 'Email', 'set.changePass': 'Change password', 'set.newPass': 'New password',
    'set.logout': 'Log out', 'set.logoutQ': 'Log out?',
    'pair.code': 'Device ID', 'pair.pair': 'Pairing code', 'pair.step1': 'Verify', 'pair.ok': 'Paired'
  }
};

let lang = localStorage.getItem('cf_lang') || ((navigator.language || 'th').startsWith('th') ? 'th' : 'en');
if (!DICT[lang]) lang = 'th';

export const getLang = () => lang;
export function setLang(l) {
  lang = DICT[l] ? l : 'th';
  localStorage.setItem('cf_lang', lang);
  document.documentElement.lang = lang;
}
document.documentElement.lang = lang;

export function t(key, vars) {
  let s = DICT[lang][key] ?? DICT.th[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
