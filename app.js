// TeamFlow - Web Application Logic with Cloudflare API & Offline Fallback

// 1. User Database (Mock Authentication)
const USERS = {
    supervisor: {
        username: 'supervisor',
        password: 'admin',
        displayName: 'หัวหน้างาน (Supervisor)',
        role: 'supervisor',
        avatarInitials: 'SV',
        avatarBg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'
    },
    somchai: {
        username: 'somchai',
        password: '1234',
        displayName: 'คุณสมชาย (Somchai)',
        role: 'member',
        avatarInitials: 'SC',
        avatarBg: 'linear-gradient(135deg, #10b981 0%, #047857 100%)'
    },
    somsri: {
        username: 'somsri',
        password: '1234',
        displayName: 'คุณสมศรี (Somsri)',
        role: 'member',
        avatarInitials: 'SS',
        avatarBg: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)'
    },
    wichai: {
        username: 'wichai',
        password: '1234',
        displayName: 'คุณวิชัย (Wichai)',
        role: 'member',
        avatarInitials: 'WC',
        avatarBg: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)'
    }
};

// 2. Global State Variables
let tasks = [];
let currentUser = null;
let editingTaskId = null; // Track task currently being edited in modal
let usingLocalStorageFallback = false;

// Get formatted today date (YYYY-MM-DD)
function getTodayString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

// 3. Initialize and Data Fetching
async function initApp() {
    // Load session user if logged in previously
    const storedUser = sessionStorage.getItem('teamflow_current_user');
    if (storedUser && USERS[storedUser]) {
        currentUser = USERS[storedUser];
    }

    // Load tasks from Cloudflare Server or local cache
    await loadTasks();

    setupEventListeners();
    renderApp();
}

// Fetch tasks from Cloudflare API
async function loadTasks() {
    try {
        const response = await fetch('/api/tasks');
        if (response.ok) {
            tasks = await response.json();
            usingLocalStorageFallback = false;
            // Cache tasks to LocalStorage for offline capability
            saveTasksToLocalStorage();
        } else {
            throw new Error("Cloudflare backend returned an error response.");
        }
    } catch (err) {
        console.warn("Could not reach Cloudflare API. Switching to LocalStorage cache.", err);
        usingLocalStorageFallback = true;
        
        const storedTasks = localStorage.getItem('teamflow_tasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        } else {
            // Seed defaults locally if both offline and storage is empty
            seedDefaultTasks();
        }
    }
}

// Seed default tasks (used on fresh load when offline or DB empty)
function seedDefaultTasks() {
    const today = new Date();
    const getOffsetDate = (daysOffset) => {
        const d = new Date(today);
        d.setDate(today.getDate() + daysOffset);
        return d.toISOString().split('T')[0];
    };

    tasks = [
        {
            id: 'task-1',
            title: 'ออกแบบ UX/UI หน้าแรกของระบบสำหรับลูกค้า',
            desc: 'ร่างแบบ Wireframe และกำหนดสีของธีมสว่าง (Light Glassmorphism) ให้ทีมพัฒนาตรวจสอบความถูกต้อง',
            assignee: 'somchai',
            createdDate: getOffsetDate(-3),
            deadline: getOffsetDate(5),
            status: 'todo'
        },
        {
            id: 'task-2',
            title: 'พัฒนาหน้าจอแก้ไขโปรไฟล์และเชื่อมต่อ API',
            desc: 'เขียนโค้ด React ส่วนการแก้ไขรูปภาพโปรไฟล์ รายละเอียดติดต่อ และประวัติการทำงานของพนักงาน',
            assignee: 'somchai',
            createdDate: getOffsetDate(-2),
            deadline: getOffsetDate(1),
            status: 'inprogress'
        },
        {
            id: 'task-3',
            title: 'เขียนเอกสารคู่มือการจัดซื้อสินค้าสำหรับพนักงานใหม่',
            desc: 'ทำสรุปขั้นตอนการขอซื้อและเบิกจ่ายเงินทุน รวมถึงการประสานงานกับแผนกบัญชีและการเงิน',
            assignee: 'somsri',
            createdDate: getOffsetDate(-4),
            deadline: getOffsetDate(0),
            status: 'review'
        },
        {
            id: 'task-4',
            title: 'แก้ไขบั๊กการดึงสถิติ Dashboard ย้อนหลัง',
            desc: 'พบปัญหาเมื่อผู้ใช้เลือกช่วงเวลานานกว่า 3 เดือน ข้อมูลจะแสดงผลเพี้ยน แก้ไขใน SQL query และแคชข้อมูล',
            assignee: 'wichai',
            createdDate: getOffsetDate(-5),
            deadline: getOffsetDate(-1),
            status: 'done'
        },
        {
            id: 'task-5',
            title: 'จัดทำแผนการตลาดออนไลน์สำหรับไตรมาส 3',
            desc: 'คิดกลยุทธ์การยิงโฆษณาในสื่อสังคมออนไลน์ ตั้งงบประมาณ และกำหนดกลุ่มเป้าหมายเชิงลึก',
            assignee: 'somsri',
            createdDate: getOffsetDate(0),
            deadline: getOffsetDate(7),
            status: 'todo'
        },
        {
            id: 'task-6',
            title: 'เตรียมสไลด์นำเสนอเป้าหมายรายสัปดาห์ต่อผู้บริหาร',
            desc: 'รวบรวมรายงานความก้าวหน้าโครงการจากพนักงานทุกคน สรุปปัญหาอุปสรรคและแผนการแก้ไขด่วน',
            assignee: 'wichai',
            createdDate: getOffsetDate(-1),
            deadline: getOffsetDate(-2),
            status: 'todo'
        }
    ];
    saveTasksToLocalStorage();
}

// 4. Save state helper (local cache)
function saveTasksToLocalStorage() {
    localStorage.setItem('teamflow_tasks', JSON.stringify(tasks));
}

// Send Task Create/Update Request to Server
async function saveTaskOnServer(task, isNew = false) {
    saveTasksToLocalStorage(); // Always keep local cache updated
    
    if (usingLocalStorageFallback) return;
    
    try {
        const method = isNew ? "POST" : "PUT";
        const response = await fetch('/api/tasks', {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(task)
        });
        if (!response.ok) {
            throw new Error(`Server returned error: ${response.statusText}`);
        }
    } catch (err) {
        console.error("API error while saving task on server. Falling back to local storage.", err);
        usingLocalStorageFallback = true;
    }
}

// Send Task Delete Request to Server
async function deleteTaskFromServer(taskId) {
    saveTasksToLocalStorage(); // Update local cache
    
    if (usingLocalStorageFallback) return;
    
    try {
        const response = await fetch('/api/tasks', {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: taskId })
        });
        if (!response.ok) {
            throw new Error(`Server returned error: ${response.statusText}`);
        }
    } catch (err) {
        console.error("API error while deleting task on server. Falling back to local storage.", err);
        usingLocalStorageFallback = true;
    }
}

// 5. Event Listeners Registration
function setupEventListeners() {
    // Login Submission
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    
    // Logout Button
    document.getElementById('btn-logout').addEventListener('click', handleLogout);
    
    // Supervisor Actions
    document.getElementById('btn-create-task').addEventListener('click', () => openTaskModal());
    document.getElementById('supervisor-search').addEventListener('input', renderSupervisorDashboard);
    document.getElementById('filter-assignee').addEventListener('change', renderSupervisorDashboard);
    document.getElementById('filter-status').addEventListener('change', renderSupervisorDashboard);
    
    // Member Actions
    document.getElementById('btn-member-create-task').addEventListener('click', () => {
        openTaskModal(null, currentUser.username);
    });

    // Modal Buttons
    document.getElementById('btn-close-modal').addEventListener('click', closeTaskModal);
    document.getElementById('btn-cancel-task').addEventListener('click', closeTaskModal);
    document.getElementById('task-form').addEventListener('submit', handleTaskFormSubmit);

    // Setup Kanban columns Drag & Drop Listeners
    const columns = document.querySelectorAll('.kanban-column');
    columns.forEach(col => {
        col.addEventListener('dragover', handleDragOver);
        col.addEventListener('dragenter', handleDragEnter);
        col.addEventListener('dragleave', handleDragLeave);
        col.addEventListener('drop', handleDrop);
    });
}

// ==================== AUTHENTICATION LOGIC ====================

function handleLogin(e) {
    e.preventDefault();
    const selectedUsername = document.getElementById('login-user').value;
    const enteredPassword = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    if (!selectedUsername) return;

    const user = USERS[selectedUsername];
    if (user && user.password === enteredPassword) {
        currentUser = user;
        sessionStorage.setItem('teamflow_current_user', user.username);
        
        // Reset login form fields
        document.getElementById('login-password').value = '';
        errorEl.classList.add('hidden');
        
        // Render dashboard or board
        renderApp();
    } else {
        errorEl.classList.remove('hidden');
    }
}

function handleLogout() {
    currentUser = null;
    sessionStorage.removeItem('teamflow_current_user');
    renderApp();
}

// ==================== VIEWS RENDERING ====================

function renderApp() {
    const loginScreen = document.getElementById('login-screen');
    const mainLayout = document.getElementById('main-layout');
    const supervisorView = document.getElementById('supervisor-view');
    const memberView = document.getElementById('member-view');

    // Re-initialize lucide icons for elements already on page
    lucide.createIcons();

    if (!currentUser) {
        // Show Login Screen
        loginScreen.classList.remove('hidden');
        mainLayout.classList.add('hidden');
        return;
    }

    // Hide login screen, show layout
    loginScreen.classList.add('hidden');
    mainLayout.classList.remove('hidden');

    // Render User Header Profile
    const avatarEl = document.getElementById('user-avatar');
    avatarEl.textContent = currentUser.avatarInitials;
    avatarEl.style.background = currentUser.avatarBg;
    document.getElementById('user-display-name').textContent = currentUser.displayName;
    document.getElementById('user-display-role').textContent = currentUser.role === 'supervisor' ? 'หัวหน้าแผนก' : 'ทีมงาน';

    // Show view based on user role
    if (currentUser.role === 'supervisor') {
        supervisorView.classList.remove('hidden');
        memberView.classList.add('hidden');
        
        // Reset filters
        document.getElementById('supervisor-search').value = '';
        document.getElementById('filter-assignee').value = 'all';
        document.getElementById('filter-status').value = 'all';
        
        renderSupervisorDashboard();
    } else {
        supervisorView.classList.add('hidden');
        memberView.classList.remove('hidden');
        
        // Set board title
        document.getElementById('member-board-title').textContent = `บอร์ดงานของ ${currentUser.displayName}`;
        
        renderMemberKanban();
    }
}

// ==================== SUPERVISOR DASHBOARD LOGIC ====================

function calculateDeadlineStatus(deadlineStr) {
    const today = new Date(getTodayString());
    const deadline = new Date(deadlineStr);
    
    // Clear hours to compare calendar dates only
    today.setHours(0,0,0,0);
    deadline.setHours(0,0,0,0);

    const diffTime = deadline - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return { text: 'เลยกำหนดส่ง', class: 'overdue' };
    } else if (diffDays === 0) {
        return { text: 'ส่งวันนี้!', class: 'warning' };
    } else if (diffDays === 1) {
        return { text: 'ส่งพรุ่งนี้', class: 'warning' };
    } else if (diffDays <= 3) {
        return { text: `อีก ${diffDays} วัน`, class: 'warning' };
    } else {
        return { text: `อีก ${diffDays} วัน`, class: 'normal' };
    }
}

function renderSupervisorDashboard() {
    // 1. Update stats
    const total = tasks.length;
    const pending = tasks.filter(t => t.status === 'todo' || t.status === 'inprogress').length;
    const review = tasks.filter(t => t.status === 'review').length;
    
    // Overdue calculation
    const todayStr = getTodayString();
    const overdue = tasks.filter(t => t.status !== 'done' && t.deadline < todayStr).length;

    document.getElementById('stat-total-tasks').textContent = total;
    document.getElementById('stat-pending-tasks').textContent = pending;
    document.getElementById('stat-review-tasks').textContent = review;
    document.getElementById('stat-overdue-tasks').textContent = overdue;

    // 2. Filter tasks
    const searchQuery = document.getElementById('supervisor-search').value.toLowerCase().trim();
    const filterAssignee = document.getElementById('filter-assignee').value;
    const filterStatus = document.getElementById('filter-status').value;

    let filteredTasks = tasks.filter(task => {
        // Text search (title or description)
        const matchesSearch = task.title.toLowerCase().includes(searchQuery) || 
                              (task.desc && task.desc.toLowerCase().includes(searchQuery));
        
        // Assignee filter
        const matchesAssignee = filterAssignee === 'all' || 
                                (filterAssignee === 'unassigned' && !task.assignee) ||
                                (task.assignee === filterAssignee);

        // Status filter
        const matchesStatus = filterStatus === 'all' || task.status === filterStatus;

        return matchesSearch && matchesAssignee && matchesStatus;
    });

    // Update table count badge
    document.getElementById('filtered-task-count').textContent = `${filteredTasks.length} งาน`;

    // 3. Render grid list
    const tbody = document.getElementById('supervisor-task-list');
    tbody.innerHTML = '';

    if (filteredTasks.length === 0) {
        tbody.innerHTML = `
            <div class="no-data">
                <i data-lucide="inbox" style="width: 48px; height: 48px;"></i>
                <p>ไม่พบคิวกิจกรรมหรือชิ้นงานตรงตามเงื่อนไขค้นหา</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    // Sort: Overdue first, then by deadline
    filteredTasks.sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1;
        if (a.status !== 'done' && b.status === 'done') return -1;
        return new Date(a.deadline) - new Date(b.deadline);
    });

    filteredTasks.forEach(task => {
        const row = document.createElement('div');
        row.className = 'grid-table-row';
        
        // Status calculations
        const statusMap = {
            todo: { text: 'ต้องทำ (To Do)', class: 'todo' },
            inprogress: { text: 'กำลังทำ (In Progress)', class: 'inprogress' },
            review: { text: 'รอตรวจทาน (Review)', class: 'review' },
            done: { text: 'เสร็จสิ้น (Done)', class: 'done' }
        };
        const statusInfo = statusMap[task.status] || { text: task.status, class: 'todo' };
        
        // Deadline Status
        const deadInfo = calculateDeadlineStatus(task.deadline);
        const isTaskDone = task.status === 'done';

        // Assignee details
        const assigneeUser = USERS[task.assignee];
        const assigneeHTML = assigneeUser ? `
            <div class="task-cell-assignee">
                <div class="assignee-avatar" style="background: ${assigneeUser.avatarBg}">
                    ${assigneeUser.avatarInitials}
                </div>
                <span>${assigneeUser.displayName.split(' ')[0]}</span>
            </div>
        ` : `<span class="text-muted">ไม่ได้มอบหมาย</span>`;

        // Render Row Content
        row.innerHTML = `
            <div class="task-cell-title">
                <span class="task-title-text">${escapeHTML(task.title)}</span>
                <span class="task-desc-text" title="${escapeHTML(task.desc || '')}">${escapeHTML(task.desc || 'ไม่มีรายละเอียด')}</span>
            </div>
            <div>${assigneeHTML}</div>
            <div class="task-cell-date">${formatDateThai(task.createdDate)}</div>
            <div class="task-cell-deadline">
                <span>${formatDateThai(task.deadline)}</span>
                ${isTaskDone ? '' : `<br><span class="deadline-badge ${deadInfo.class}">${deadInfo.text}</span>`}
            </div>
            <div>
                <span class="status-badge ${statusInfo.class}">${statusInfo.text}</span>
            </div>
            <div class="cell-actions">
                <button class="btn-icon-action btn-edit-task" data-id="${task.id}" title="แก้ไขงาน">
                    <i data-lucide="edit-3" style="width:16px; height:16px;"></i>
                </button>
                <button class="btn-icon-action delete btn-delete-task" data-id="${task.id}" title="ลบงาน">
                    <i data-lucide="trash-2" style="width:16px; height:16px;"></i>
                </button>
            </div>
        `;
        
        tbody.appendChild(row);
    });

    // Attach Event Listeners to dynamic buttons
    tbody.querySelectorAll('.btn-edit-task').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const taskId = e.currentTarget.getAttribute('data-id');
            openTaskModal(taskId);
        });
    });

    tbody.querySelectorAll('.btn-delete-task').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const taskId = e.currentTarget.getAttribute('data-id');
            deleteTask(taskId);
        });
    });

    lucide.createIcons();
}

// ==================== TEAM MEMBER KANBAN LOGIC ====================

function renderMemberKanban() {
    // Clear columns
    const columns = {
        todo: document.getElementById('column-todo-list'),
        inprogress: document.getElementById('column-inprogress-list'),
        review: document.getElementById('column-review-list'),
        done: document.getElementById('column-done-list')
    };

    Object.keys(columns).forEach(key => {
        columns[key].innerHTML = '';
    });

    // Counters
    const counts = { todo: 0, inprogress: 0, review: 0, done: 0 };

    // Filter tasks for current user
    const userTasks = tasks.filter(t => t.assignee === currentUser.username);

    userTasks.forEach(task => {
        counts[task.status]++;
        
        const card = document.createElement('div');
        card.className = 'kanban-card';
        card.setAttribute('draggable', 'true');
        card.setAttribute('data-id', task.id);
        
        // Add drag event listeners
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);

        // Calculate Deadline info
        const deadInfo = calculateDeadlineStatus(task.deadline);
        const isTaskDone = task.status === 'done';

        // Render card inner content
        card.innerHTML = `
            <div class="card-header-area">
                <span class="card-title">${escapeHTML(task.title)}</span>
                <button class="btn-card-edit" data-id="${task.id}" title="แก้ไขงาน">
                    <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                </button>
            </div>
            ${task.desc ? `<p class="card-desc">${escapeHTML(task.desc)}</p>` : ''}
            <div class="card-meta">
                <span class="card-date" title="วันที่สร้าง"><i data-lucide="calendar"></i> ${formatDateThaiShort(task.createdDate)}</span>
                <span class="card-deadline-tag" title="วันกำหนดส่ง">
                    <i data-lucide="clock"></i>
                    <span class="deadline-value">${formatDateThaiShort(task.deadline)}</span>
                </span>
                ${isTaskDone ? '' : `<span class="deadline-badge ${deadInfo.class}">${deadInfo.text}</span>`}
            </div>
            
            <!-- Move status buttons for Mobile / Touch screens -->
            <div class="card-controls">
                ${task.status !== 'todo' ? `
                    <button class="btn-move-status btn-move-prev" data-id="${task.id}" data-current="${task.status}">
                        <i data-lucide="chevron-left" style="width:12px; height:12px;"></i> กลับ
                    </button>
                ` : '<div></div>'}
                
                ${task.status !== 'done' ? `
                    <button class="btn-move-status btn-move-next" data-id="${task.id}" data-current="${task.status}">
                        ถัดไป <i data-lucide="chevron-right" style="width:12px; height:12px;"></i>
                    </button>
                ` : '<div></div>'}
            </div>
        `;

        if (columns[task.status]) {
            columns[task.status].appendChild(card);
        }
    });

    // Update counts tags
    Object.keys(counts).forEach(key => {
        document.getElementById(`count-${key}`).textContent = counts[key];
        
        // Show empty screen in column if no tasks
        if (counts[key] === 0) {
            columns[key].innerHTML = `
                <div style="text-align: center; color: var(--text-muted); font-size: 13px; padding: 24px 0;">
                    ไม่มีงานในคอลัมน์นี้
                </div>
            `;
        }
    });

    // Attach click event for Card edit button
    const editBtns = document.querySelectorAll('.btn-card-edit');
    editBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const taskId = e.currentTarget.getAttribute('data-id');
            openTaskModal(taskId, currentUser.username);
        });
    });

    // Attach click events for Mobile movement control
    const prevBtns = document.querySelectorAll('.btn-move-prev');
    prevBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const taskId = e.currentTarget.getAttribute('data-id');
            const currentStatus = e.currentTarget.getAttribute('data-current');
            moveStatus(taskId, currentStatus, -1);
        });
    });

    const nextBtns = document.querySelectorAll('.btn-move-next');
    nextBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const taskId = e.currentTarget.getAttribute('data-id');
            const currentStatus = e.currentTarget.getAttribute('data-current');
            moveStatus(taskId, currentStatus, 1);
        });
    });

    lucide.createIcons();
}

// Mobile movement flow helper
function moveStatus(taskId, currentStatus, direction) {
    const statusOrder = ['todo', 'inprogress', 'review', 'done'];
    const currentIndex = statusOrder.indexOf(currentStatus);
    if (currentIndex === -1) return;

    const newIndex = currentIndex + direction;
    if (newIndex >= 0 && newIndex < statusOrder.length) {
        const targetTask = tasks.find(t => t.id === taskId);
        if (targetTask) {
            targetTask.status = statusOrder[newIndex];
            
            // Save locally and on server
            saveTaskOnServer(targetTask, false);
            renderMemberKanban();
        }
    }
}

// ==================== DRAG AND DROP KANBAN LOGIC ====================

let draggedCard = null;

function handleDragStart(e) {
    draggedCard = this;
    this.classList.add('dragging');
    e.dataTransfer.setData('text/plain', this.getAttribute('data-id'));
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd() {
    this.classList.remove('dragging');
    draggedCard = null;
    
    // Remove drag-over class from all columns
    document.querySelectorAll('.kanban-column').forEach(col => {
        col.classList.remove('drag-over');
    });
}

function handleDragOver(e) {
    e.preventDefault(); // Required to allow drop
    e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
    e.preventDefault();
    this.classList.add('drag-over');
}

function handleDragLeave() {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
    
    const taskId = e.dataTransfer.getData('text/plain');
    const newStatus = this.getAttribute('data-status');
    
    if (taskId && newStatus) {
        const targetTask = tasks.find(t => t.id === taskId);
        // Security check: Only allow moving if assignee is logged-in user
        if (targetTask && targetTask.assignee === currentUser.username) {
            targetTask.status = newStatus;
            
            // Save locally and on server
            saveTaskOnServer(targetTask, false);
            renderMemberKanban();
        }
    }
}

// ==================== TASK FORM & MODAL ACTIONS ====================

function openTaskModal(taskId = null, lockedAssignee = null) {
    const modal = document.getElementById('task-modal');
    const modalTitle = document.getElementById('modal-title');
    const form = document.getElementById('task-form');
    
    form.reset();
    editingTaskId = taskId;

    // Reset date fields to defaults
    document.getElementById('task-date').value = getTodayString();
    
    const assigneeGroup = document.getElementById('form-assignee-group');
    const selectAssignee = document.getElementById('task-assignee');
    const selectStatus = document.getElementById('task-status');

    if (currentUser.role === 'supervisor') {
        // Supervisor has full access
        assigneeGroup.classList.remove('hidden');
        selectAssignee.required = true;
    } else {
        // Members cannot assign to others. Auto select themselves.
        assigneeGroup.classList.add('hidden');
        selectAssignee.value = currentUser.username;
        selectAssignee.required = false;
    }

    if (taskId) {
        // EDIT MODE
        modalTitle.textContent = 'แก้ไขรายละเอียดงาน';
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            document.getElementById('task-id').value = task.id;
            document.getElementById('task-title').value = task.title;
            document.getElementById('task-desc').value = task.desc || '';
            document.getElementById('task-date').value = task.createdDate;
            document.getElementById('task-deadline').value = task.deadline;
            
            selectAssignee.value = task.assignee;
            selectStatus.value = task.status;
        }
    } else {
        // CREATE MODE
        modalTitle.textContent = lockedAssignee ? 'เพิ่มงานใหม่ของฉัน' : 'มอบหมายงานใหม่';
        document.getElementById('task-id').value = '';
        
        // Clear value and set future deadline as default (e.g. +3 days)
        const defaultDeadline = new Date();
        defaultDeadline.setDate(defaultDeadline.getDate() + 3);
        const yyyy = defaultDeadline.getFullYear();
        const mm = String(defaultDeadline.getMonth() + 1).padStart(2, '0');
        const dd = String(defaultDeadline.getDate()).padStart(2, '0');
        document.getElementById('task-deadline').value = `${yyyy}-${mm}-${dd}`;
        
        if (lockedAssignee) {
            selectAssignee.value = lockedAssignee;
        } else {
            selectAssignee.selectedIndex = 0;
        }
        selectStatus.value = 'todo';
    }

    modal.classList.remove('hidden');
    lucide.createIcons();
}

function closeTaskModal() {
    const modal = document.getElementById('task-modal');
    modal.classList.add('hidden');
    editingTaskId = null;
}

function handleTaskFormSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('task-id').value;
    const title = document.getElementById('task-title').value.trim();
    const desc = document.getElementById('task-desc').value.trim();
    const assignee = document.getElementById('task-assignee').value;
    const status = document.getElementById('task-status').value;
    const createdDate = document.getElementById('task-date').value;
    const deadline = document.getElementById('task-deadline').value;

    if (!title || !deadline) return;

    let targetTask = null;
    let isNew = false;

    if (id) {
        // Update existing task
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            tasks[taskIndex] = {
                ...tasks[taskIndex],
                title,
                desc,
                assignee,
                status,
                deadline
            };
            targetTask = tasks[taskIndex];
        }
    } else {
        // Create new task
        isNew = true;
        const newId = 'task-' + Date.now();
        targetTask = {
            id: newId,
            title,
            desc,
            assignee,
            status,
            createdDate,
            deadline
        };
        tasks.push(targetTask);
    }

    if (targetTask) {
        saveTaskOnServer(targetTask, isNew);
    }
    
    closeTaskModal();
    
    // Rerender active screen
    if (currentUser.role === 'supervisor') {
        renderSupervisorDashboard();
    } else {
        renderMemberKanban();
    }
}

function deleteTask(taskId) {
    if (confirm('คุณต้องการลบงานนี้ใช่หรือไม่? ข้อมูลจะไม่สามารถกู้คืนได้')) {
        tasks = tasks.filter(t => t.id !== taskId);
        deleteTaskFromServer(taskId);
        renderSupervisorDashboard();
    }
}

// ==================== UTILITY FORMATTING FUNCTIONS ====================

// Simple HTML escaping helper
function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Format Thai Date: 2026-07-15 -> 15 ก.ค. 2569
function formatDateThaiShort(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;

    const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const monthsShort = [
        'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
        'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
    ];

    const day = date.getDate();
    const month = monthsShort[date.getMonth()];
    const yearBE = date.getFullYear() + 543; // convert BE

    return `${day} ${month} ${yearBE}`;
}

// Format Thai Date Long: 2026-07-15 -> 15 กรกฎาคม 2569
function formatDateThai(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;

    const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const thaiMonths = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];

    const day = date.getDate();
    const month = thaiMonths[date.getMonth()];
    const yearBE = date.getFullYear() + 543;

    return `${day} ${month} ${yearBE}`;
}

// Startup execution
window.addEventListener('DOMContentLoaded', initApp);
