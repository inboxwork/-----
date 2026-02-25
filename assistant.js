document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadPendingRequests();
    loadConfirmedAppointments();
    loadFollowupAppointments();
    loadHistory();
    setupEventListeners();
    setupSlotsManagement();
});

// متغيرات عامة
let currentConfirmRequest = null;
let currentPaymentRequest = null;

function setupEventListeners() {
    // تبديل التبويبات
    document.querySelectorAll('.tab-btn-warm').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn-warm').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane-warm').forEach(p => p.classList.remove('active'));
            
            e.target.classList.add('active');
            document.getElementById(e.target.dataset.tab).classList.add('active');
        });
    });
    
    document.getElementById('refreshBtn').addEventListener('click', refreshAll);
    document.getElementById('manageSlotsBtn').addEventListener('click', () => {
        document.getElementById('slotsModal').style.display = 'block';
        loadAvailableSlots();
    });
    
    document.getElementById('applyFilters').addEventListener('click', loadConfirmedAppointments);
    
    // إغلاق النوافذ
    document.querySelectorAll('.close-warm').forEach(close => {
        close.addEventListener('click', () => {
            document.getElementById('confirmModal').style.display = 'none';
            document.getElementById('slotsModal').style.display = 'none';
            document.getElementById('paymentModal').style.display = 'none';
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-warm')) {
            e.target.style.display = 'none';
        }
    });
    
    // أزرار النافذة
    document.getElementById('finalConfirmBtn').addEventListener('click', finalizeConfirmation);
    document.getElementById('cancelModalBtn').addEventListener('click', () => {
        document.getElementById('confirmModal').style.display = 'none';
    });
}

function refreshAll() {
    loadStats();
    loadPendingRequests();
    loadConfirmedAppointments();
    loadFollowupAppointments();
    loadHistory();
    showNotification('تم التحديث', 'success');
}

function loadStats() {
    const today = new Date().toISOString().split('T')[0];
    
    const newRequests = appointmentRequests.filter(r => r.status === 'pending').length;
    const todayConfirmed = appointmentRequests.filter(r => 
        r.status === 'confirmed' && r.date === today
    ).length;
    
    document.getElementById('newRequests').textContent = newRequests;
    document.getElementById('todayConfirmed').textContent = todayConfirmed;
    document.getElementById('pendingCount').textContent = newRequests;
}

// ========== طلبات جديدة ==========
function loadPendingRequests() {
    const container = document.getElementById('pendingContainer');
    const pending = appointmentRequests.filter(r => r.status === 'pending');
    
    if (pending.length === 0) {
        container.innerHTML = '<div class="no-data">🎉 مفيش طلبات جديدة!</div>';
        return;
    }
    
    container.innerHTML = pending.map(request => `
        <div class="request-card" data-id="${request.id}">
            <div class="request-header">
                <h3>
                    <i class="fas fa-user-circle"></i>
                    ${request.patientName}
                </h3>
                <span class="status-badge pending">في الانتظار</span>
            </div>
            
            <div class="details-grid">
                <div class="detail-item">
                    <i class="fab fa-whatsapp"></i>
                    <span>${request.patientPhone}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-md"></i>
                    <span>${request.doctorName}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>${formatDate(request.date)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span>${request.time}</span>
                </div>
            </div>
            
            ${request.reason ? `
                <div class="detail-item">
                    <i class="fas fa-notes-medical"></i>
                    <span>${request.reason}</span>
                </div>
            ` : ''}
            
            <div class="actions">
                <button class="btn-confirm-warm" onclick="openConfirmModal(${request.id})">
                    <i class="fas fa-check"></i> تأكيد
                </button>
                <button class="btn-delete-warm" onclick="deleteRequest(${request.id})">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        </div>
    `).join('');
}

// ========== المواعيد المؤكدة (مع أيقونة تسجيل الدفع) ==========
function loadConfirmedAppointments() {
    const container = document.getElementById('confirmedContainer');
    const filterDate = document.getElementById('filterDate').value;
    const filterDoctor = document.getElementById('filterDoctor').value;
    
    let confirmed = appointmentRequests.filter(r => r.status === 'confirmed');
    
    if (filterDate) {
        confirmed = confirmed.filter(r => r.date === filterDate);
    }
    
    if (filterDoctor) {
        confirmed = confirmed.filter(r => r.doctorName === filterDoctor);
    }
    
    if (confirmed.length === 0) {
        container.innerHTML = '<div class="no-data">📋 ولا موعد مؤكد</div>';
        return;
    }
    
    container.innerHTML = confirmed.map(request => `
        <div class="request-card" data-id="${request.id}">
            <div class="request-header">
                <h3>
                    <i class="fas fa-user-circle"></i>
                    ${request.patientName}
                </h3>
                <span class="status-badge confirmed">مؤكد ✓</span>
                <!-- أيقونة تسجيل الدفع والمتابعة -->
                <button class="payment-icon-btn" onclick="openPaymentModal(${request.id})" title="تسجيل الدفع والمتابعة">
                    <i class="fas fa-money-bill-wave"></i>
                </button>
            </div>
            
            <div class="details-grid">
                <div class="detail-item">
                    <i class="fab fa-whatsapp"></i>
                    <span>${request.patientPhone}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-md"></i>
                    <span>${request.doctorName}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>${formatDate(request.date)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span>${request.time}</span>
                </div>
                
                <!-- عرض حالة الدفع لو مسجل -->
                ${request.paid ? 
                    `<div class="detail-item paid-status">
                        <i class="fas fa-check-circle" style="color: #28a745;"></i>
                        <span>تم الدفع: ${request.paidAmount} ج.م</span>
                    </div>` : 
                    `<div class="detail-item unpaid-status">
                        <i class="fas fa-hourglass-half" style="color: #B75D42;"></i>
                        <span>لم يتم الدفع بعد</span>
                    </div>`
                }
            </div>
            
            ${request.followup ? `
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span>🔄 متابعة: ${formatDate(request.followup.date)} الساعة ${request.followup.time}</span>
                </div>
            ` : ''}
            
            ${request.doctorNotes ? `
                <div class="detail-item">
                    <i class="fas fa-notes-medical"></i>
                    <span>${request.doctorNotes}</span>
                </div>
            ` : ''}
            
            <div class="actions">
                <button class="btn-delete-warm" onclick="deleteRequest(${request.id})">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        </div>
    `).join('');
}

// ========== فتح نافذة تسجيل الدفع والمتابعة ==========
function openPaymentModal(requestId) {
    const request = appointmentRequests.find(r => r.id === requestId);
    if (!request) return;
    
    currentPaymentRequest = request;
    
    // تعبئة ملخص المريض
    const summary = document.getElementById('paymentPatientSummary');
    summary.innerHTML = `
        <p><strong>المريض:</strong> ${request.patientName}</p>
        <p><strong>الدكتور:</strong> ${request.doctorName}</p>
        <p><strong>التاريخ:</strong> ${formatDate(request.date)}</p>
        <p><strong>الوقت:</strong> ${request.time}</p>
        ${request.price ? `<p><strong>السعر المتفق عليه:</strong> ${request.price} ج.م</p>` : ''}
    `;
    
    // تعيين الحد الأدنى لتاريخ المتابعة (بعد الغد)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('paymentFollowupDate').min = tomorrow.toISOString().split('T')[0];
    
    // تفريغ الحقول
    document.getElementById('paymentAmount').value = '';
    document.getElementById('paymentFollowupDate').value = '';
    document.getElementById('paymentFollowupTime').value = '';
    document.getElementById('remainingAmount').value = '';
    document.getElementById('paymentNotes').value = '';
    
    document.getElementById('paymentModal').style.display = 'block';
}

// ========== إرسال رسالة الدفع والمتابعة ع الواتساب ==========
function sendPaymentAndFollowup() {
    if (!currentPaymentRequest) return;
    
    const paidAmount = document.getElementById('paymentAmount').value;
    const followupDate = document.getElementById('paymentFollowupDate').value;
    const followupTime = document.getElementById('paymentFollowupTime').value;
    const remainingAmount = document.getElementById('remainingAmount').value;
    const notes = document.getElementById('paymentNotes').value;
    
    if (!paidAmount) {
        alert('الرجاء إدخال المبلغ المدفوع');
        return;
    }
    
    // تسجيل الدفع في البيانات
    currentPaymentRequest.paid = true;
    currentPaymentRequest.paidAmount = parseInt(paidAmount);
    currentPaymentRequest.paidAt = new Date().toISOString();
    
    // إضافة متابعة لو موجودة
    if (followupDate && followupTime) {
        currentPaymentRequest.followup = {
            date: followupDate,
            time: followupTime,
            status: 'pending'
        };
    }
    
    // إضافة الملاحظات
    if (notes) {
        currentPaymentRequest.paymentNotes = notes;
    }
    
    saveRequests();
    
    // بناء رسالة الواتساب
    let message = `🧾 *عيادتي - إيصال الدفع*\n\n`;
    message += `أهلاً ${currentPaymentRequest.patientName}،\n`;
    message += `شكراً لثقتك بنا 🤎\n\n`;
    message += `📋 *تفاصيل الزيارة:*\n`;
    message += `👨‍⚕️ الدكتور: ${currentPaymentRequest.doctorName}\n`;
    message += `📅 التاريخ: ${formatDate(currentPaymentRequest.date)}\n`;
    message += `⏰ الوقت: ${currentPaymentRequest.time}\n\n`;
    
    message += `💰 *المبلغ المدفوع:* ${paidAmount} ج.م\n`;
    
    if (remainingAmount) {
        message += `⏳ *المتبقي:* ${remainingAmount} ج.م\n`;
    }
    
    if (followupDate && followupTime) {
        message += `\n🔄 *موعد المتابعة:*\n`;
        message += `📅 ${formatDate(followupDate)}\n`;
        message += `⏰ ${followupTime}\n`;
    }
    
    if (notes) {
        message += `\n📝 *ملاحظات:*\n${notes}\n`;
    }
    
    message += `\nنتمنى لك الشفاء العاجل 💚\n`;
    message += `عيادتي - دايماً في خدمتك`;
    
    // إرسال الواتساب
    sendWhatsAppMessage(currentPaymentRequest.patientPhone, message);
    
    // إغلاق النافذة
    closePaymentModal();
    
    // تحديث الصفحة
    refreshAll();
    
    showNotification('✅ تم إرسال الإيصال للمريض', 'success');
}

// ========== إغلاق نافذة الدفع ==========
function closePaymentModal() {
    document.getElementById('paymentModal').style.display = 'none';
    currentPaymentRequest = null;
}

// ========== متابعات ==========
function loadFollowupAppointments() {
    const container = document.getElementById('followupContainer');
    const followups = appointmentRequests.filter(r => r.followup?.status === 'pending');
    
    if (followups.length === 0) {
        container.innerHTML = '<div class="no-data">✨ ولا متابعة النهاردة</div>';
        return;
    }
    
    container.innerHTML = followups.map(request => `
        <div class="request-card">
            <div class="request-header">
                <h3>
                    <i class="fas fa-user-circle"></i>
                    ${request.patientName}
                </h3>
                <span class="status-badge followup">متابعة</span>
            </div>
            
            <div class="details-grid">
                <div class="detail-item">
                    <i class="fab fa-whatsapp"></i>
                    <span>${request.patientPhone}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-md"></i>
                    <span>${request.doctorName}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>${formatDate(request.followup.date)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span>${request.followup.time}</span>
                </div>
                ${request.paid ? 
                    `<div class="detail-item">
                        <i class="fas fa-check-circle" style="color: #28a745;"></i>
                        <span>مدفوع: ${request.paidAmount} ج.م</span>
                    </div>` : 
                    `<div class="detail-item">
                        <i class="fas fa-hourglass-half" style="color: #B75D42;"></i>
                        <span>لم يدفع</span>
                    </div>`
                }
            </div>
            
            <div class="actions">
                <button class="btn-confirm-warm" onclick="completeFollowup(${request.id})">
                    <i class="fas fa-check"></i> تمت المتابعة
                </button>
                <button class="btn-followup-warm" onclick="rescheduleFollowup(${request.id})">
                    <i class="fas fa-redo"></i> إعادة جدولة
                </button>
                <button class="btn-delete-warm" onclick="deleteRequest(${request.id})">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        </div>
    `).join('');
}

function completeFollowup(requestId) {
    const request = appointmentRequests.find(r => r.id === requestId);
    if (request && request.followup) {
        request.followup.status = 'completed';
        saveRequests();
        refreshAll();
        
        // إرسال رسالة للمريض
        const message = `☕ عيادتي\n\nتم تسجيل متابعتك مع ${request.doctorName} بنجاح. شكراً لثقتك 🤎`;
        sendWhatsAppMessage(request.patientPhone, message);
        
        showNotification('تم تسجيل المتابعة', 'success');
    }
}

function rescheduleFollowup(requestId) {
    const request = appointmentRequests.find(r => r.id === requestId);
    if (request) {
        currentConfirmRequest = request;
        document.getElementById('followupDate').value = '';
        document.getElementById('followupTime').value = '';
        document.getElementById('confirmModal').style.display = 'block';
    }
}

// ========== سجل ==========
function loadHistory() {
    const container = document.getElementById('historyContainer');
    const history = appointmentRequests.filter(r => r.status === 'confirmed' && !r.followup?.status === 'pending');
    
    if (history.length === 0) {
        container.innerHTML = '<div class="no-data">📦 سجل المواعيد فاضي</div>';
        return;
    }
    
    container.innerHTML = history.slice(0, 10).map(request => `
        <div class="request-card">
            <div class="request-header">
                <h3>
                    <i class="fas fa-user-circle"></i>
                    ${request.patientName}
                </h3>
                <span class="status-badge confirmed">${formatDate(request.date)}</span>
            </div>
            
            <div class="details-grid">
                <div class="detail-item">
                    <i class="fas fa-user-md"></i>
                    <span>${request.doctorName}</span>
                </div>
                ${request.paid ? 
                    `<div class="detail-item">
                        <i class="fas fa-check-circle" style="color: #28a745;"></i>
                        <span>مدفوع: ${request.paidAmount} ج.م</span>
                    </div>` : 
                    `<div class="detail-item">
                        <i class="fas fa-times-circle" style="color: #B75D42;"></i>
                        <span>غير مدفوع</span>
                    </div>`
                }
            </div>
            
            <div class="actions">
                <button class="btn-delete-warm" onclick="deleteRequest(${request.id})">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        </div>
    `).join('');
}

// ========== حذف الطلب ==========
function deleteRequest(requestId) {
    if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
        const request = appointmentRequests.find(r => r.id === requestId);
        
        // لو الموعد لسه متاح، نرجعه تاني للمواعيد المتاحة
        if (request && request.status === 'confirmed') {
            const slotIndex = availableSlots.findIndex(s => 
                s.doctorName === request.doctorName &&
                s.date === request.date &&
                s.time === request.time
            );
            
            if (slotIndex !== -1) {
                availableSlots[slotIndex].isAvailable = true;
            } else {
                availableSlots.push({
                    id: Date.now() + Math.random() * 1000,
                    doctorName: request.doctorName,
                    date: request.date,
                    time: request.time,
                    duration: 30,
                    isAvailable: true
                });
            }
            saveSlots();
        }
        
        // نشيل الطلب
        appointmentRequests = appointmentRequests.filter(r => r.id !== requestId);
        saveRequests();
        refreshAll();
        showNotification('✅ تم حذف الطلب', 'success');
    }
}

// ========== نافذة التأكيد (لما نضغط تأكيد من الطلبات الجديدة) ==========
function openConfirmModal(requestId) {
    const request = appointmentRequests.find(r => r.id === requestId);
    if (!request) return;
    
    currentConfirmRequest = request;
    
    document.getElementById('confirmPatientName').textContent = request.patientName;
    document.getElementById('confirmDoctorName').textContent = request.doctorName;
    document.getElementById('confirmDate').textContent = formatDate(request.date);
    document.getElementById('confirmTime').textContent = request.time;
    
    // تعيين الحد الأدنى لتاريخ المتابعة (بعد الغد)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('followupDate').min = tomorrow.toISOString().split('T')[0];
    
    // تفريغ الحقول
    document.getElementById('appointmentPrice').value = '';
    document.getElementById('followupDate').value = '';
    document.getElementById('followupTime').value = '';
    document.getElementById('doctorNotes').value = '';
    
    document.getElementById('confirmModal').style.display = 'block';
}

function finalizeConfirmation() {
    if (!currentConfirmRequest) return;
    
    const price = document.getElementById('appointmentPrice').value;
    const followupDate = document.getElementById('followupDate').value;
    const followupTime = document.getElementById('followupTime').value;
    const doctorNotes = document.getElementById('doctorNotes').value;
    
    // تحديث حالة الطلب
    currentConfirmRequest.status = 'confirmed';
    if (price) currentConfirmRequest.price = parseInt(price);
    if (doctorNotes) currentConfirmRequest.doctorNotes = doctorNotes;
    currentConfirmRequest.confirmedAt = new Date().toISOString();
    currentConfirmRequest.paid = false; // لسه ما دفعش
    
    // إضافة متابعة لو موجودة
    if (followupDate && followupTime) {
        currentConfirmRequest.followup = {
            date: followupDate,
            time: followupTime,
            status: 'pending'
        };
    }
    
    // إزالة الموعد من المتاح
    const slotIndex = availableSlots.findIndex(s => 
        s.doctorName === currentConfirmRequest.doctorName &&
        s.date === currentConfirmRequest.date &&
        s.time === currentConfirmRequest.time &&
        s.isAvailable === true
    );
    
    if (slotIndex !== -1) {
        availableSlots[slotIndex].isAvailable = false;
        saveSlots();
    }
    
    saveRequests();
    
    // إرسال رسالة تأكيد للمريض (إنه يجي بس من غير فلوس)
    sendConfirmationMessage(currentConfirmRequest);
    
    // إغلاق النافذة
    document.getElementById('confirmModal').style.display = 'none';
    
    // تحديث الصفحة
    refreshAll();
    
    showNotification('✅ تم تأكيد الحجز وإرسال الرسالة', 'success');
}

function sendConfirmationMessage(appointment) {
    let message = `☕ *عيادتي*\n\n`;
    message += `أهلاً ${appointment.patientName}،\n`;
    message += `تم تأكيد موعدك مع ${appointment.doctorName}\n\n`;
    message += `📅 التاريخ: ${formatDate(appointment.date)}\n`;
    message += `⏰ الوقت: ${appointment.time}\n\n`;
    
    if (appointment.doctorNotes) {
        message += `📝 ملاحظات: ${appointment.doctorNotes}\n\n`;
    }
    
    if (appointment.followup) {
        message += `🔄 موعد المتابعة: ${formatDate(appointment.followup.date)} الساعة ${appointment.followup.time}\n\n`;
    }
    
    message += `نتمنى لك الشفاء العاجل 🤎`;
    
    sendWhatsAppMessage(appointment.patientPhone, message);
}

// ========== إدارة المواعيد المتاحة ==========
function setupSlotsManagement() {
    document.getElementById('addSlotBtn').addEventListener('click', addNewSlot);
}

function loadAvailableSlots() {
    const container = document.getElementById('slotsList');
    const slots = availableSlots.filter(s => s.isAvailable).sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.time.localeCompare(b.time);
    });
    
    if (slots.length === 0) {
        container.innerHTML = '<div class="no-data">📅 مفيش مواعيد متاحة</div>';
        return;
    }
    
    container.innerHTML = slots.map(slot => `
        <div class="slot-item" data-id="${slot.id}">
            <div class="slot-item-info">
                <span>👨‍⚕️ ${slot.doctorName}</span>
                <span>📅 ${formatDate(slot.date)}</span>
                <span>⏰ ${slot.time}</span>
            </div>
            <div class="slot-item-actions">
                <button onclick="deleteSlot('${slot.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function addNewSlot() {
    const doctorName = document.getElementById('slotDoctor').value;
    const date = document.getElementById('slotDate').value;
    const time = document.getElementById('slotTime').value;
    
    if (!doctorName || !date || !time) {
        alert('الرجاء إدخال جميع البيانات');
        return;
    }
    
    // التحقق من عدم وجود تعارض
    if (checkSlotConflict(doctorName, date, time)) {
        alert('هذا الموعد موجود بالفعل!');
        return;
    }
    
    const newSlot = {
        id: Date.now() + Math.random() * 1000,
        doctorName: doctorName,
        date: date,
        time: time,
        duration: 30,
        isAvailable: true
    };
    
    availableSlots.push(newSlot);
    saveSlots();
    
    // تفريغ الحقول
    document.getElementById('slotDate').value = '';
    document.getElementById('slotTime').value = '';
    
    loadAvailableSlots();
    showNotification('✅ تم إضافة الموعد بنجاح', 'success');
}

function deleteSlot(slotId) {
    if (confirm('هل أنت متأكد من حذف هذا الموعد؟')) {
        availableSlots = availableSlots.filter(s => s.id != slotId);
        saveSlots();
        loadAvailableSlots();
        showNotification('✅ تم حذف الموعد', 'success');
    }
}

// ========== إشعارات ==========
function showNotification(message, type = 'success') {
    alert(message);
}