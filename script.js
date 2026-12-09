
// ==============================
// HTMLの要素を取得
// ==============================

const addTaskButton = document.getElementById("addTaskButton");
const taskForm = document.getElementById("taskForm");
const cancelButton = document.getElementById("cancelButton");
const taskList = document.getElementById("taskList");

const taskName = document.getElementById("taskName");
const taskDate = document.getElementById("taskDate");
const taskTime = document.getElementById("taskTime");

const roadCount = document.getElementById("roadCount");
const weather = document.getElementById("weather");
const overdueCount = document.getElementById("overdueCount");
const road = document.querySelector(".road");

const repeatSettings = document.getElementById("repeatSettings");
const repeatType = document.getElementById("repeatType");
const weekdaySettings = document.getElementById("weekdaySettings");
const intervalSettings = document.getElementById("intervalSettings");
const repeatInterval = document.getElementById("repeatInterval");


// ==============================
// 保存データの読み込み
// ==============================

const savedData = JSON.parse(
    localStorage.getItem("myRoadData") || "{}"
);

let tasks = savedData.tasks || [];
let totalCompleted = savedData.totalCompleted || 0;
let series = savedData.series || [];
let editingId = null;

let completionHistory = savedData.completionHistory || [];


// 以前の達成済みタスクを履歴に引き継ぐ
tasks.filter(task => task.completed).forEach(task => {

    const exists = completionHistory.some(
        history => history.id === task.id
    );

    if (!exists) {
        completionHistory.push({
            id: task.id,
            name: task.name,
            date: task.date,
            time: task.time,
            completedAt: task.completedAt
        });
    }
});


// IDが重複しないようにする
let nextId = [
    ...tasks,
    ...completionHistory,
    ...series
].reduce(
    (next, item) => Math.max(next, Number(item.id) + 1 || 1),
    Math.max(1, savedData.nextId || 1)
);


// ==============================
// データ保存
// ==============================

function saveData() {

    const data = {
        tasks,
        totalCompleted,
        nextId,
        series,
        completionHistory
    };

    localStorage.setItem(
        "myRoadData",
        JSON.stringify(data)
    );
}


// ==============================
// 日付を扱う関数
// ==============================

function formatDate(date) {

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
}

function parseDate(dateString) {
    return new Date(dateString + "T12:00:00");
}


// ==============================
// 繰り返し設定の表示
// ==============================

repeatType.addEventListener("change", updateRepeatOptions);

function updateRepeatOptions() {

    weekdaySettings.hidden =
        repeatType.value !== "weekdays";

    intervalSettings.hidden =
        repeatType.value !== "custom";

    repeatInterval.disabled =
        repeatType.value !== "custom" || repeatSettings.hidden;
}


// ==============================
// 次の繰り返し日を計算
// ==============================

function getNextDate(currentDate, rule) {

    const date = parseDate(currentDate);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    switch (rule.type) {

        case "daily":

            date.setDate(date.getDate() + 1);
            break;

        case "weekly":

            date.setDate(date.getDate() + 7);
            break;

        case "monthly":

            date.setDate(1);
            date.setMonth(date.getMonth() + 1);

            const lastDay = new Date(
                date.getFullYear(),
                date.getMonth() + 1,
                0
            ).getDate();

            date.setDate(
                Math.min(rule.originalDay, lastDay)
            );

            break;

        case "weekdays":

            if (!rule.days || rule.days.length === 0) {
                return null;
            }

            do {
                date.setDate(date.getDate() + 1);
            } while (!rule.days.includes(date.getDay()));

            break;

        case "custom":

            if (!Number.isInteger(rule.interval) ||
                rule.interval < 1) {
                return null;
            }

            date.setDate(date.getDate() + rule.interval);
            break;

        default:
            return null;
    }

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return formatDate(date);
}


// ==============================
// 繰り返しタスクを自動生成
// ==============================

function generateRecurringTasks() {

    const today = formatDate(new Date());
    let changed = false;

    series.forEach(rule => {

        if (!rule.active) {
            return;
        }

        while (rule.nextDate && rule.nextDate <= today) {

            const currentDate = rule.nextDate;

            tasks.push({
                id: nextId++,
                name: rule.name,
                date: currentDate,
                time: rule.time,
                completed: false,
                completedAt: null,
                seriesId: rule.id,
                repeatLabel: rule.label
            });

            rule.nextDate = getNextDate(currentDate, rule);

            if (rule.nextDate &&
                rule.nextDate <= currentDate) {
                rule.nextDate = null;
            }

            changed = true;
        }
    });

    if (changed) {
        saveData();
    }
}


// ==============================
// タスク追加フォーム
// ==============================

addTaskButton.addEventListener("click", function () {

    editingId = null;

    taskForm.reset();

    taskDate.value = formatDate(new Date());
    taskTime.value = "23:00";

    repeatSettings.hidden = false;

    updateRepeatOptions();

    taskForm.hidden = false;
    addTaskButton.hidden = true;

    taskName.focus();
});


cancelButton.addEventListener("click", closeForm);


function closeForm() {

    taskForm.hidden = true;
    addTaskButton.hidden = false;

    taskForm.reset();

    repeatSettings.hidden = false;
    editingId = null;

    updateRepeatOptions();
}


// ==============================
// タスクの登録・編集
// ==============================

taskForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const name = taskName.value.trim();

    if (!name || !taskDate.value || !taskTime.value) {
        return;
    }

    // 既存タスクの編集
    if (editingId !== null) {

        const task = tasks.find(
            t => t.id === editingId
        );

        if (task && !task.completed) {

            task.name = name;
            task.date = taskDate.value;
            task.time = taskTime.value;
        }

    } else {

        // 新しいタスクの登録
        const type = repeatType.value;

        const days = Array.from(
            weekdaySettings.querySelectorAll("input:checked")
        ).map(input => Number(input.value));

        const interval = Number(repeatInterval.value);

        if (type === "weekdays" && days.length === 0) {

            alert("曜日を選択してください");
            return;
        }

        if (type === "custom" &&
            (!Number.isInteger(interval) ||
             interval < 1 || interval > 3650)) {

            alert("繰り返す間隔を正しく入力してください");
            return;
        }

        const labels = {

            none: "",
            daily: "毎日",
            weekly: "毎週",
            monthly: "毎月",

            weekdays: days.map(
                d => ["日", "月", "火", "水", "木", "金", "土"][d]
            ).join("・") + "曜日",

            custom: interval + "日に1回"
        };

        const newTask = {

            id: nextId++,
            name: name,
            date: taskDate.value,
            time: taskTime.value,
            completed: false,
            completedAt: null,
            seriesId: null,
            repeatLabel: labels[type]
        };


        // 繰り返しルールの保存
        if (type !== "none") {

            const rule = {

                id: newTask.id,
                name: name,
                time: taskTime.value,
                type: type,
                days: days,
                interval: interval,

                originalDay:
                    parseDate(taskDate.value).getDate(),

                label: labels[type],
                active: true
            };

            rule.nextDate = getNextDate(
                taskDate.value,
                rule
            );

            newTask.seriesId = rule.id;

            series.push(rule);
        }

        tasks.push(newTask);
    }

    saveData();

    generateRecurringTasks();

    displayTasks();

    closeForm();
});


// ==============================
// タスク達成
// ==============================

function completeTask(id) {

    const task = tasks.find(
        t => t.id === id
    );

    if (task && !task.completed) {

        task.completed = true;

        task.completedAt =
            new Date().toISOString();

        // 累計歩数を増やす
        totalCompleted += 1;

        // 達成履歴を残す
        completionHistory.push({

            id: task.id,
            name: task.name,
            date: task.date,
            time: task.time,
            completedAt: task.completedAt
        });

        saveData();

        if (editingId === id) {
            closeForm();
        }

        displayTasks();

        updateRoadCount();
    }
}


// ==============================
// タスク編集
// ==============================

function editTask(id) {

    const task = tasks.find(
        t => t.id === id
    );

    if (!task || task.completed) {
        return;
    }

    editingId = id;

    taskName.value = task.name;
    taskDate.value = task.date;
    taskTime.value = task.time;

    // 編集は今回のタスクだけ
    repeatSettings.hidden = true;
    updateRepeatOptions();

    taskForm.hidden = false;
    addTaskButton.hidden = true;

    taskName.focus();
}


// ==============================
// タスク削除
// ==============================

function deleteTask(id) {

    const task = tasks.find(
        t => t.id === id
    );

    if (!task) {
        return;
    }

    if (!confirm("このタスクを削除しますか？")) {
        return;
    }

    const rule = series.find(
        r => r.id === task.seriesId && r.active
    );

    if (rule) {

        const stop = confirm(
            "今後の繰り返しも停止しますか？\n" +
            "キャンセルを押すと今回のタスクだけ削除します。"
        );

        if (stop) {
            rule.active = false;
        }
    }

    tasks = tasks.filter(
        t => t.id !== id
    );

    if (editingId === id) {
        closeForm();
    }

    // 達成履歴と歩数は削除しない
    saveData();

    displayTasks();
}


// ==============================
// 累計達成数と道の更新
// ==============================

function updateRoadCount() {

    roadCount.textContent =
        totalCompleted + " 歩";

    // アニメーションがある場合
    if (typeof animateRoadTo === "function") {

        animateRoadTo(totalCompleted);

    } else if (typeof renderRoad === "function") {

        renderRoad(totalCompleted);
    }
}


// ==============================
// 期限超過の判定
// ==============================

function isOverdue(task) {

    const deadline = new Date(
        task.date + "T" + task.time
    );

    return !task.completed &&
        new Date() > deadline;
}


// ==============================
// 天気の更新
// ==============================

function updateWeather() {

    const count =
        tasks.filter(isOverdue).length;

    overdueCount.textContent =
        "期限超過：" + count + "件";

    let weatherType;

    if (count === 0) {

        weather.textContent = "☀️ 晴れ";
        weatherType = "sunny";

    } else if (count <= 2) {

        weather.textContent = "☁️ 曇り";
        weatherType = "cloudy";

    } else {

        weather.textContent = "🌧️ 雨";
        weatherType = "rainy";
    }

    // 天気が同じ場合はアニメーションを維持
    ["sunny", "cloudy", "rainy"].forEach(type => {

        road.classList.toggle(
            type,
            type === weatherType
        );
    });
}


// ==============================
// タスク一覧の表示
// ==============================

function displayTasks() {

    updateWeather();

    if (typeof updateNavigationSummary === "function") {

        updateNavigationSummary();
    }

    taskList.innerHTML = "";

    if (tasks.length === 0) {

        taskList.textContent =
            "まだタスクがありません";

        return;
    }

    const sortedTasks = [...tasks].sort(function (a, b) {

    // 達成済みタスクは下に移動
    if (a.completed !== b.completed) {
        return Number(a.completed) - Number(b.completed);
    }

    // 達成済みは達成日時が新しい順
    if (a.completed && b.completed) {
        return new Date(b.completedAt)
            - new Date(a.completedAt);
    }

    // 未達成は期限が近い順
    return new Date(a.date + "T" + a.time)
        - new Date(b.date + "T" + b.time);
});

sortedTasks.forEach(function (task) {

        const taskItem =
            document.createElement("div");

        taskItem.className = "task-item";

        if (task.completed) {

            taskItem.classList.add("completed");

        } else if (isOverdue(task)) {

            taskItem.classList.add("overdue");
        }


        // 達成ボタン
        const completeButton =
            document.createElement("button");

        completeButton.className =
            "complete-button";

        completeButton.textContent =
            task.completed ? "✓" : "○";

        completeButton.disabled =
            task.completed;

        completeButton.setAttribute(
            "aria-label", "タスクを達成"
        );

        completeButton.addEventListener(
            "click",
            function () {
                completeTask(task.id);
            }
        );


        // タスク情報
        const info =
            document.createElement("div");

        info.className = "task-info";

        const title =
            document.createElement("h3");

        title.textContent = task.name;

        const deadline =
            document.createElement("p");


        if (task.completed) {

            const originalDeadline = new Date(
                task.date + "T" + task.time
            );

            deadline.textContent =
                new Date(task.completedAt) > originalDeadline
                ? "遅延達成"
                : "期限内に達成";

        } else if (isOverdue(task)) {

            deadline.textContent =
                "期限超過：" +
                task.date + " " + task.time;

        } else {

            deadline.textContent =
                "期限：" +
                task.date + " " + task.time;
        }

        info.appendChild(title);
        info.appendChild(deadline);


        // 繰り返し設定の表示
        if (task.repeatLabel) {

            const repeatInfo =
                document.createElement("p");

            repeatInfo.className =
                "repeat-label";

            repeatInfo.textContent =
                "↻ " + task.repeatLabel;

            info.appendChild(repeatInfo);
        }


        // 編集・削除ボタン
        const actions =
            document.createElement("div");

        actions.className = "task-actions";


        const editButton =
            document.createElement("button");

        editButton.className = "edit-button";
        editButton.textContent = "✎";

        editButton.setAttribute(
            "aria-label", "タスクを編集"
        );

        editButton.addEventListener(
            "click",
            function () {
                editTask(task.id);
            }
        );


        const deleteButton =
            document.createElement("button");

        deleteButton.className = "delete-button";
        deleteButton.textContent = "🗑";

        deleteButton.setAttribute(
            "aria-label", "タスクを削除"
        );

        deleteButton.addEventListener(
            "click",
            function () {
                deleteTask(task.id);
            }
        );


        if (!task.completed) {

            actions.appendChild(editButton);
        }

        actions.appendChild(deleteButton);

        taskItem.appendChild(completeButton);
        taskItem.appendChild(info);
        taskItem.appendChild(actions);

        taskList.appendChild(taskItem);
    });
}


// ==============================
// アプリの初期表示
// ==============================

generateRecurringTasks();

saveData();

displayTasks();

updateRoadCount();

updateRepeatOptions();


// ==============================
// 10秒ごとに期限を確認
// ==============================

setInterval(function () {

    generateRecurringTasks();

    displayTasks();

}, 10000);


// ==============================
// アプリに戻ったときの処理
// ==============================

document.addEventListener(
    "visibilitychange",
    function () {

        if (!document.hidden) {

            generateRecurringTasks();

            displayTasks();

            updateRoadCount();
        }
    }
);
