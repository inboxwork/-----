// ==================== البيانات الأساسية ====================
let doctors = [
    {
        id: 1,
        name: 'د. أحمد محمد',
        specialization: 'قلب',
        availableSlots: []
    },
    {
        id: 2,
        name: 'د. سارة علي',
        specialization: 'أطفال',
        availableSlots: []
    },
    {
        id: 3,
        name: 'د. خالد عمر',
        specialization: 'عظام',
        availableSlots: []
    }
];

// طلبات الحجز
let appointmentRequests = JSON.parse(localStorage.getItem('appointmentRequests')) || [];

// المواعيد المتاحة
let availableSlots = JSON.parse(localStorage.getItem('availableSlots')) || [];

// ==================== دوال حفظ البيانات ====================
function saveRequests() {
    localStorage.setItem('appointmentRequests', JSON.stringify(appointmentRequests));
}

function saveSlots() {
    localStorage.setItem('availableSlots', JSON.stringify(availableSlots));
}

// ==================== دوال مساعدة ====================
function formatDate(dateString) {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    return new Date(dateString).toLocaleDateString('ar-EG', options);
}

function formatTime(timeString) {
    return timeString;
}

// ==================== دوال المواعيد المتاحة ====================
function getAvailableSlotsForDoctor(doctorName, date = null) {
    return availableSlots.filter(slot => 
        slot.doctorName === doctorName && 
        slot.isAvailable === true &&
        (!date || slot.date === date)
    ).sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.time.localeCompare(b.time);
    });
}

function checkSlotConflict(doctorName, date, time, excludeSlotId = null) {
    return availableSlots.some(slot => 
        slot.doctorName === doctorName &&
        slot.date === date &&
        slot.time === time &&
        slot.id !== excludeSlotId &&
        slot.isAvailable === true
    );
}

// ==================== إرسال رسالة واتساب ====================
function sendWhatsAppMessage(phoneNumber, message) {
    // تنظيف رقم الهاتف
    const cleanPhone = phoneNumber.replace(/[^0-9]/g, '');
    
    // إضافة كود البلد لو مش موجود (مصر 20)
    let fullPhone = cleanPhone;
    if (cleanPhone.startsWith('0')) {
        fullPhone = '20' + cleanPhone.substring(1);
    }
    
    // إنشاء رابط واتساب
    const whatsappUrl = `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
    
    // فتح الرابط في نافذة جديدة
    window.open(whatsappUrl, '_blank');
    
    console.log(`✅ تم تحويل رسالة واتساب إلى ${phoneNumber}`);
}

// ==================== إنشاء مواعيد افتراضية (لو مفيش) ====================
if (availableSlots.length === 0) {
    // إنشاء مواعيد للأسبوع الجاي
    const today = new Date();
    
    for (let i = 1; i <= 7; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        const dateString = date.toISOString().split('T')[0];
        
        // لكل دكتور
        doctors.forEach(doctor => {
            // إضافة 4 مواعيد في اليوم (10 ص، 12 م، 2 م، 4 م)
            const times = ['10:00', '12:00', '14:00', '16:00'];
            
            times.forEach(time => {
                availableSlots.push({
                    id: Date.now() + Math.random() * 1000,
                    doctorName: doctor.name,
                    date: dateString,
                    time: time,
                    duration: 30,
                    isAvailable: true
                });
            });
        });
    }
    saveSlots();
    console.log('✅ تم إنشاء مواعيد افتراضية');
}

// ==================== كود صفحة المريض ====================
if (!window.location.pathname.includes('assistant.html')) {
    console.log('📱 صفحة المريض - جاهزة');
    
    const doctorSelect = document.getElementById('doctorName');
    const slotContainer = document.getElementById('availableSlotsContainer');
    const slotSelect = document.getElementById('appointmentSlot');
    const submitBtn = document.getElementById('submitBtn');
    const messageEl = document.getElementById('message');
    
    // دالة إظهار الرسائل
    function showMessage(text, type) {
        messageEl.textContent = text;
        messageEl.className = `message-popup-warm ${type}`;
        messageEl.style.display = 'block';
        
        // إخفاء الرسالة بعد 5 ثواني
        setTimeout(() => {
            messageEl.style.display = 'none';
        }, 5000);
    }
    
    // عند اختيار دكتور
    doctorSelect.addEventListener('change', function() {
        const selectedDoctor = this.value;
        console.log('👨‍⚕️ تم اختيار:', selectedDoctor);
        
        if (selectedDoctor) {
            const slots = getAvailableSlotsForDoctor(selectedDoctor);
            console.log('📅 المواعيد المتاحة:', slots.length);
            
            if (slots.length > 0) {
                slotSelect.innerHTML = '<option value="">-- اختار الوقت المناسب --</option>';
                
                // تجميع المواعيد حسب التاريخ
                const slotsByDate = {};
                slots.forEach(slot => {
                    if (!slotsByDate[slot.date]) {
                        slotsByDate[slot.date] = [];
                    }
                    slotsByDate[slot.date].push(slot);
                });
                
                // ترتيب التواريخ
                const sortedDates = Object.keys(slotsByDate).sort();
                
                // عرض المواعيد مجمعة
                sortedDates.forEach(date => {
                    const optgroup = document.createElement('optgroup');
                    optgroup.label = formatDate(date);
                    
                    // ترتيب المواعيد حسب الوقت
                    slotsByDate[date].sort((a, b) => a.time.localeCompare(b.time));
                    
                    slotsByDate[date].forEach(slot => {
                        const option = document.createElement('option');
                        option.value = `${slot.date}|${slot.time}`;
                        
                        // تحويل الوقت لصيغة مفهومة
                        let timeDisplay = slot.time;
                        if (slot.time >= '12:00') {
                            const hour = parseInt(slot.time.split(':')[0]);
                            if (hour === 12) {
                                timeDisplay = '12:00 مساءً';
                            } else {
                                timeDisplay = (hour - 12) + ':00 مساءً';
                            }
                        } else {
                            timeDisplay = slot.time + ' صباحاً';
                        }
                        
                        option.textContent = timeDisplay;
                        optgroup.appendChild(option);
                    });
                    
                    slotSelect.appendChild(optgroup);
                });
                
                slotContainer.style.display = 'block';
                submitBtn.disabled = false;
            } else {
                slotContainer.style.display = 'block';
                slotSelect.innerHTML = '<option value="">😔 لا توجد مواعيد متاحة لهذا الطبيب</option>';
                submitBtn.disabled = true;
            }
        } else {
            slotContainer.style.display = 'none';
            submitBtn.disabled = true;
        }
    });
    
    // تقديم طلب الحجز
    document.getElementById('appointmentForm').addEventListener('submit', function(e) {
        e.preventDefault();
        console.log('📝 بدء تقديم طلب حجز');
        
        const selectedSlot = document.getElementById('appointmentSlot').value;
        if (!selectedSlot) {
            showMessage('الرجاء اختيار موعد', 'error');
            return;
        }
        
        const [date, time] = selectedSlot.split('|');
        
        // التحقق من البيانات
        const patientName = document.getElementById('patientName').value.trim();
        const patientPhone = document.getElementById('patientPhone').value.trim();
        const doctorName = document.getElementById('doctorName').value;
        const reason = document.getElementById('reason').value.trim();
        
        if (!patientName || !patientPhone || !doctorName) {
            showMessage('الرجاء إدخال جميع البيانات المطلوبة', 'error');
            return;
        }
        
        // التحقق من صحة رقم الهاتف (رقم مصري)
        if (!/^01[0-9]{9}$/.test(patientPhone)) {
            showMessage('رقم الهاتف غير صحيح (يجب أن يكون 11 رقم ويبدأ بـ 01)', 'error');
            return;
        }
        
        // إنشاء الطلب
        const request = {
            id: Date.now(),
            patientName: patientName,
            patientPhone: patientPhone,
            doctorName: doctorName,
            date: date,
            time: time,
            reason: reason,
            status: 'pending', // pending, confirmed, followup, rejected
            createdAt: new Date().toISOString(),
            source: 'website'
        };
        
        console.log('✅ طلب جديد:', request);
        
        // حفظ الطلب
        appointmentRequests.push(request);
        saveRequests();
        
        // إظهار رسالة نجاح
        showMessage('✅ تم إرسال طلبك بنجاح! سنرسل لك تأكيد عبر الواتساب قريباً', 'success');
        
        // تفريغ النموذج
        this.reset();
        slotContainer.style.display = 'none';
        submitBtn.disabled = true;
        
        // لفة بسيطة لأعلى الصفحة
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
        
        console.log('🔔 إشعار: طلب جديد في انتظار المراجعة');
    });
    
    // منع تقديم النموذج بالضغط على Enter
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
            }
        });
    });
    
    console.log('✅ صفحة المريض جاهزة تماماً');
}