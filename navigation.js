
// ==============================
// 画面切り替え
// ==============================

const pages = {
    home: document.getElementById("homePage"),
    tasks: document.getElementById("tasksPage"),
    history: document.getElementById("historyPage")
};

const navButtons =
    document.querySelectorAll(".nav-button");

const landscapeSection =
    document.querySelector(".road");

let currentPage = "home";

function showPage(pageName) {

    if (!pages[pageName]) {
        return;
    }

    currentPage = pageName;

    // 選択した画面だけを表示
    Object.keys(pages).forEach(function (name) {

        pages[name].hidden = name !== pageName;

    });

    // 同じ道をホームと道のり画面で使う
    if (pageName === "home") {

        document.getElementById("homeRoad")
            .appendChild(landscapeSection);

    } else if (pageName === "history") {

        document.getElementById("historyRoad")
            .appendChild(landscapeSection);

    }

    // ナビゲーションの色を変更
    navButtons.forEach(function (button) {

        const active =
            button.dataset.go === pageName;

        button.classList.toggle("active", active);

        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }

    });

    updateNavigationSummary();

    window.scrollTo(0, 0);
}


// ==============================
// ボタンを押したときの処理
// ==============================

document.querySelectorAll("[data-go]")
    .forEach(function (button) {

        button.addEventListener("click", function () {

            showPage(button.dataset.go);

        });

    });


// ==============================
// ホーム画面の達成状況
// ==============================

function updateNavigationSummary() {

    const today = formatDate(new Date());

    // 今日が期限の未達成タスク
    const unfinishedToday = tasks.filter(
        task => task.date === today && !task.completed
    ).length;

    // 今日が期限の達成済みタスク
    // 削除したタスクの達成記録も含める
    const completedToday = completionHistory.filter(
        task => task.date === today
    ).length;

    const totalToday =
        unfinishedToday + completedToday;

    document.getElementById("todayCount")
        .textContent =
            completedToday + " / " +
            totalToday + " 件";

    const progress = totalToday === 0
        ? 0
        : completedToday / totalToday * 100;

    document.getElementById("todayProgress")
        .style.width = progress + "%";

    document.getElementById("historyCount")
        .textContent = totalCompleted + " 歩";

    if (currentPage === "history") {
        displayHistory();
    }
}


// ==============================
// 達成履歴の表示
// ==============================

function displayHistory() {

    const historyList =
        document.getElementById("historyList");

    historyList.innerHTML = "";

    const completedTasks = [...completionHistory]
        .sort(function (a, b) {

            return new Date(b.completedAt)
                - new Date(a.completedAt);
        });

    if (completedTasks.length === 0) {

        historyList.textContent =
            "まだ達成したタスクがありません";

        return;
    }

    completedTasks.forEach(function (task) {

        const item =
            document.createElement("div");

        item.className = "history-item";

        const title =
            document.createElement("h3");

        title.textContent = "✓ " + task.name;

        const date =
            document.createElement("p");

        date.textContent =
            "達成日時：" +
            new Date(task.completedAt)
                .toLocaleString("ja-JP");

        const deadline =
            document.createElement("p");

        const originalDeadline = new Date(
            task.date + "T" + task.time
        );

        const late =
            new Date(task.completedAt) > originalDeadline;

        deadline.textContent = late
            ? "遅延達成"
            : "期限内に達成";

        deadline.style.color = late
            ? "#b78b52"
            : "#527b60";

        item.appendChild(title);
        item.appendChild(date);
        item.appendChild(deadline);

        historyList.appendChild(item);
    });
}


// ==============================
// 最初はホーム画面を表示
// ==============================

showPage("home");
