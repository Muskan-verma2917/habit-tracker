const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

let allHabits = JSON.parse(localStorage.getItem('myHabitTrackerData')) || [];
let allTasks = JSON.parse(localStorage.getItem('myHabitTasksData')) || {}; 

let activeTab = 0;
let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();

const todayInit = new Date();
let selectedDateStr = `${todayInit.getFullYear()}-${String(todayInit.getMonth()+1).padStart(2,'0')}-${String(todayInit.getDate()).padStart(2,'0')}`;

function saveData() {
  localStorage.setItem('myHabitTrackerData', JSON.stringify(allHabits));
  localStorage.setItem('myHabitTasksData', JSON.stringify(allTasks));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; 
  t.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-sm font-medium toast-show';
  setTimeout(() => { t.className += ' hidden'; }, 2000);
}

// ---------------- HABITS TAB LOGIC ----------------
function renderTabs() {
  const bar = document.getElementById('tabBar');
  bar.innerHTML = ''; 

  allHabits.forEach((h, i) => {
    let tab = document.createElement('button');
    tab.textContent = h.habit_name;
    tab.className = 'px-4 py-3 text-sm whitespace-nowrap cursor-pointer transition-all ' + (i === activeTab ? 'tab-active' : 'tab-inactive');
    tab.addEventListener('click', () => { 
      activeTab = i; 
      renderTabs(); 
      renderCalendar(); 
      renderTasks(); // Tab change hone par Tasks bhi update honge
    });
    bar.appendChild(tab);
  });

  if (allHabits.length > 0) {
    let delBtn = document.createElement('button');
    delBtn.className = 'ml-auto px-4 py-3 text-sm opacity-50 hover:opacity-100 hover:text-red-500 flex-shrink-0 transition-colors cursor-pointer';
    delBtn.innerHTML = '<i data-lucide="trash-2" style="width:16px;height:16px;"></i>';
    delBtn.addEventListener('click', deleteHabit);
    bar.appendChild(delBtn);
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ---------------- CALENDAR LOGIC ----------------
function renderCalendar() {
  document.getElementById('monthLabel').textContent = MONTHS[viewMonth] + ' ' + viewYear;

  const empty = document.getElementById('emptyState');
  const cal = document.getElementById('calendarArea');
  
  if (allHabits.length === 0) { 
    empty.classList.remove('hidden'); 
    cal.classList.add('hidden'); 
    return; 
  }
  
  empty.classList.add('hidden'); 
  cal.classList.remove('hidden');

  const dh = document.getElementById('dayHeaders');
  if (!dh.children.length) {
    DAYS.forEach(d => { 
      const s = document.createElement('span'); s.textContent = d; dh.appendChild(s); 
    });
  }

  const habit = allHabits[activeTab];
  if (!habit) return;
  const checked = new Set((habit.checked_dates || '').split(',').filter(Boolean));

  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = ''; 

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const totalCells = firstDay + daysInMonth;
  const today = new Date();

  let checkedCount = 0;
  for (let i = 0; i < totalCells; i++) {
    const cell = document.createElement('div');
    
    if (i < firstDay) { 
      grid.appendChild(cell);
      continue; 
    }

    const day = i - firstDay + 1;
    const dateStr = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const isChecked = checked.has(dateStr);
    if (isChecked) checkedCount++;
    const isToday = today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === day;
    const isSelected = dateStr === selectedDateStr;

    cell.dataset.date = dateStr;
    cell.className = 'w-full aspect-square flex items-center justify-center rounded-lg text-sm cursor-pointer transition-all font-semibold';
    
    if (isChecked) {
      cell.style.background = 'var(--primary)';
      cell.style.color = '#fff';
      cell.style.fontSize = '20px';
      cell.style.fontWeight = '700';
      cell.innerHTML = '✓';
    } else {
      cell.style.background = 'var(--surface)';
      cell.style.color = 'var(--text-col)';
      cell.style.fontSize = '16px';
      cell.style.fontWeight = '600';
      cell.innerHTML = String(day);
    }

    if (isSelected) {
      cell.style.boxShadow = '0 0 0 2px var(--text-col)';
    } else if (isToday && !isChecked) {
      cell.style.border = '2px solid var(--primary)';
    }

    grid.appendChild(cell);
  }

  const stats = document.getElementById('statsBar');
  const percent = daysInMonth > 0 ? Math.round(checkedCount/daysInMonth*100) : 0;
  stats.innerHTML = `<span>✅ ${checkedCount}/${daysInMonth} days</span><span>•</span><span>📊 ${percent}% complete</span>`;
}

function toggleDay(dateStr) {
  const habit = allHabits[activeTab];
  if (!habit) return;

  const checked = new Set((habit.checked_dates || '').split(',').filter(Boolean));
  if (checked.has(dateStr)) checked.delete(dateStr); 
  else checked.add(dateStr);

  habit.checked_dates = [...checked].join(',');
  saveData();
}

function deleteHabit() {
  if (!allHabits[activeTab]) return;
  allHabits.splice(activeTab, 1);
  activeTab = Math.max(0, activeTab - 1);
  saveData();
  renderTabs();
  renderCalendar();
  renderTasks();
  showToast('Habit deleted');
}

// ---------------- TASKS LOGIC (UPDATED FOR SPECIFIC HABIT) ----------------
function getTaskKey() {
  if (allHabits.length === 0) return null;
  const habitName = allHabits[activeTab].habit_name;
  // Key format: HabitName_Date (e.g. "Gym_2024-04-30")
  return `${habitName}_${selectedDateStr}`;
}

function renderTasks() {
  const list = document.getElementById('taskList');
  list.innerHTML = '';

  if (allHabits.length === 0) {
    document.getElementById('selectedDateText').textContent = 'Today';
    return;
  }

  const dateObj = new Date(selectedDateStr);
  const todayObj = new Date();
  const isToday = dateObj.toDateString() === todayObj.toDateString();
  const currentHabitName = allHabits[activeTab].habit_name;
  
  // Heading mein Habit ka naam bhi dikhega
  const dateDisplay = isToday ? 'Today' : dateObj.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
  document.getElementById('selectedDateText').textContent = `${dateDisplay} (${currentHabitName})`;

  const taskKey = getTaskKey();
  const tasksForDay = allTasks[taskKey] || [];
  
  if (tasksForDay.length === 0) {
    list.innerHTML = '<p class="text-xs opacity-50 py-3 text-center">No tasks for this day. Enjoy!</p>';
    return;
  }

  tasksForDay.forEach((task, index) => {
    const item = document.createElement('div');
    item.className = 'flex justify-between items-center p-3 rounded-lg text-sm transition-all';
    item.style.background = 'var(--surface)';

    item.innerHTML = `
      <div class="flex items-center gap-3 flex-1 cursor-pointer" onclick="toggleTask(${index})">
        <div class="w-5 h-5 rounded border border-gray-500 flex items-center justify-center transition-colors ${task.done ? 'bg-indigo-500 border-indigo-500' : ''}">
          ${task.done ? '<i data-lucide="check" style="width:12px;height:12px;color:white;"></i>' : ''}
        </div>
        <span class="${task.done ? 'line-through opacity-50' : ''}">${task.text}</span>
      </div>
      <button onclick="deleteTask(${index})" class="opacity-50 hover:opacity-100 hover:text-red-500 ml-3">
        <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
      </button>
    `;
    list.appendChild(item);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

window.toggleTask = function(index) {
  const taskKey = getTaskKey();
  if (allTasks[taskKey] && allTasks[taskKey][index]) {
    allTasks[taskKey][index].done = !allTasks[taskKey][index].done;
    saveData();
    renderTasks();
  }
};

window.deleteTask = function(index) {
  const taskKey = getTaskKey();
  if (allTasks[taskKey]) {
    allTasks[taskKey].splice(index, 1);
    if (allTasks[taskKey].length === 0) delete allTasks[taskKey];
    saveData();
    renderTasks();
  }
};

document.getElementById('saveTaskBtn').addEventListener('click', () => {
  const input = document.getElementById('taskInput');
  const text = input.value.trim();
  if (!text) return;

  const taskKey = getTaskKey();
  if (!taskKey) return;

  if (!allTasks[taskKey]) allTasks[taskKey] = [];
  allTasks[taskKey].push({ text, done: false });
  
  input.value = '';
  saveData();
  renderTasks();
});

document.getElementById('taskInput').addEventListener('keydown', e => { 
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('saveTaskBtn').click(); } 
});

// ---------------- EVENTS & INITIALIZATION ----------------
document.getElementById('calendarGrid').addEventListener('click', (e) => {
  const cell = e.target.closest('[data-date]');
  if (cell) {
    selectedDateStr = cell.dataset.date; 
    toggleDay(selectedDateStr);          
    renderCalendar();                    
    renderTasks();                       
  }
});

document.getElementById('addBtn').addEventListener('click', () => {
  const input = document.getElementById('habitInput');
  const name = input.value.trim();
  
  if (!name) return; 
  if (allHabits.length >= 999) { showToast('Maximum habits reached!'); return; }
  
  const newHabit = { habit_name: name, checked_dates: '' };
  allHabits.push(newHabit); 
  activeTab = allHabits.length - 1; 
  
  saveData(); 
  input.value = ''; 
  
  renderTabs();
  renderCalendar();
  renderTasks();
  showToast('Habit added!');
});

document.getElementById('habitInput').addEventListener('keydown', e => { 
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('addBtn').click(); } 
});

document.getElementById('prevMonth').addEventListener('click', () => { 
  viewMonth--; 
  if (viewMonth < 0) { viewMonth = 11; viewYear--; } 
  renderCalendar(); 
});

document.getElementById('nextMonth').addEventListener('click', () => { 
  viewMonth++; 
  if (viewMonth > 11) { viewMonth = 0; viewYear++; } 
  renderCalendar(); 
});

// App Start
renderTabs();
renderCalendar();
renderTasks(); 
if (typeof lucide !== 'undefined') lucide.createIcons();