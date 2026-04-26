const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

// LocalStorage se data lena (taaki data hamesha save rahe)
let allHabits = JSON.parse(localStorage.getItem('myHabitTrackerData')) || [];
let activeTab = 0;
let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();

// Data ko LocalStorage mein save karne ka function
function saveData() {
  localStorage.setItem('myHabitTrackerData', JSON.stringify(allHabits));
}

// Toast Message dikhane ka function
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; 
  t.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-sm font-medium toast-show';
  setTimeout(() => { t.className += ' hidden'; }, 2000);
}

// Tabs (Habits ki list) Render karna
function renderTabs() {
  const bar = document.getElementById('tabBar');
  bar.innerHTML = ''; // Pehle ka sab clear karo

  allHabits.forEach((h, i) => {
    let tab = document.createElement('button');
    tab.textContent = h.habit_name;
    tab.className = 'px-4 py-3 text-sm whitespace-nowrap cursor-pointer transition-all ' + (i === activeTab ? 'tab-active' : 'tab-inactive');
    tab.addEventListener('click', () => { 
      activeTab = i; 
      renderTabs(); 
      renderCalendar(); 
    });
    bar.appendChild(tab);
  });

  // Delete button (sabse right mein)
  if (allHabits.length > 0) {
    let delBtn = document.createElement('button');
    delBtn.className = 'ml-auto px-4 py-3 text-sm opacity-50 hover:opacity-100 hover:text-red-500 flex-shrink-0 transition-colors cursor-pointer';
    delBtn.innerHTML = '<i data-lucide="trash-2" style="width:16px;height:16px;"></i>';
    delBtn.addEventListener('click', deleteHabit);
    bar.appendChild(delBtn);
  }

  // Icons ko refresh karo
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Calendar Render karna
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

  // Day headers
  const dh = document.getElementById('dayHeaders');
  if (!dh.children.length) {
    DAYS.forEach(d => { 
      const s = document.createElement('span'); 
      s.textContent = d; 
      dh.appendChild(s); 
    });
  }

  const habit = allHabits[activeTab];
  if (!habit) return;
  const checked = new Set((habit.checked_dates || '').split(',').filter(Boolean));

  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = ''; // Naya mahina banane se pehle purana grid saaf karo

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
      cell.style.border = isToday ? '2px solid var(--primary)' : 'none';
      cell.innerHTML = String(day);
    }
    grid.appendChild(cell);
  }

  // Stats update karo
  const stats = document.getElementById('statsBar');
  const percent = daysInMonth > 0 ? Math.round(checkedCount/daysInMonth*100) : 0;
  stats.innerHTML = `<span>✅ ${checkedCount}/${daysInMonth} days</span><span>•</span><span>📊 ${percent}% complete</span>`;
}

// Tick lagane aur hatane ka function
function toggleDay(dateStr) {
  const habit = allHabits[activeTab];
  if (!habit) return;

  const checked = new Set((habit.checked_dates || '').split(',').filter(Boolean));
  if (checked.has(dateStr)) checked.delete(dateStr); 
  else checked.add(dateStr);

  habit.checked_dates = [...checked].join(',');
  saveData(); // Data save kiya
  renderCalendar(); // Calendar update kiya
}

// Habit delete karne ka function
function deleteHabit() {
  if (!allHabits[activeTab]) return;
  allHabits.splice(activeTab, 1);
  activeTab = Math.max(0, activeTab - 1);
  saveData();
  renderTabs();
  renderCalendar();
  showToast('Habit deleted');
}

// Click events lagana
document.getElementById('calendarGrid').addEventListener('click', (e) => {
  const cell = e.target.closest('[data-date]');
  if (cell) toggleDay(cell.dataset.date);
});

// Naya Habit Add karna (Ab yeh bina ruke kaam karega)
document.getElementById('addBtn').addEventListener('click', () => {
  const input = document.getElementById('habitInput');
  const name = input.value.trim();
  
  if (!name) return; // Agar khali hai toh kuch mat karo
  if (allHabits.length >= 999) { showToast('Maximum habits reached!'); return; }
  
  const newHabit = { habit_name: name, checked_dates: '' };
  allHabits.push(newHabit); // List mein daala
  activeTab = allHabits.length - 1; // Naye wale ko select kiya
  
  saveData(); // LocalStorage mein save kiya
  input.value = ''; // Input box khali kiya
  
  renderTabs();
  renderCalendar();
  showToast('Habit added!');
});

// Enter key dabane par bhi add ho jaye
document.getElementById('habitInput').addEventListener('keydown', e => { 
  if (e.key === 'Enter') { 
    e.preventDefault(); 
    document.getElementById('addBtn').click(); 
  } 
});

// Mahina badalne ke buttons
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

// Start karte hi sab load karo
renderTabs();
renderCalendar();
if (typeof lucide !== 'undefined') lucide.createIcons();